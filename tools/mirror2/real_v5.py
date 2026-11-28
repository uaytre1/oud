# Mirror 2 on a real recording (docs/memory/songs-and-audio/mirror2.md). Reads only; writes nothing into songs.
# v5b plan change (Fable, 2026-11-28): the pluck combs are from the owner's oud and do not fit other players, so
#  (1) each key's combs are learned from THIS recording's own written notes (those with 150 ms or more before the next
#      note): median of the new energy (after - before) as harmonic weights (4096 FFT) and as a 31 Hz-bin comb (verify);
#  (2) the written notes are the fixed skeleton: never re-detected or re-named; the detector only proposes extra
#      picks between them (onsets more than 40 ms from every written note), verified against the note ringing;
#  (3) answer key: leave-one-out, each written note named from combs learned without it. Pass mark 90%.
# Naming: harmonics searched +-3%, clean bins only, weighted by the learned comb; octave check (energy half way
# between harmonics counts against). Same-note picks under 150 ms in a row (3+) are ONE tremolo mark, never notes.
# Only the v3 limits (th) come from the plucks (kill_test_v3.py).
# usage: python real_v5.py <plucks folder> <tuned audio> <start s> <end s, from the start> <notes: candidate .json | song .js:version> [extras.json]
# extras.json (optional): every verified extra pick with its 3 most likely notes, for tools/lab/spot_review.py --choices.
import os, re, sys, json, runpy, subprocess, numpy as np, librosa
plucks, media, start, end, src = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]; OUT = sys.argv[6] if len(sys.argv) > 6 else None
sys.argv = [sys.argv[0], plucks]
G = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kill_test_v3.py'), run_name='v3')
SR, HOP, NB, EPS, COMB, positions, midi_of, spec, onsets, th, A_, B_ = (G[k] for k in
    'SR HOP NB EPS COMB positions midi_of spec onsets th A_ B_'.split())
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
KEY = {k: float(m) for k, m in re.findall(r"(\w+):\s*\{[^}]*?midi:\s*([\d.]+)", open(os.path.join(REPO, 'js/notes.js')).read())}
if src.endswith('.json'): W = [(float(n[0]), KEY[n[1]]) for n in json.load(open(src))['notes']]
else:
    f, ver = src.split(':'); s = open(f).read(); a = s.index("id: '%s'" % ver); b = s.find("\n    id: '", a + 10); b = len(s) if b < 0 else b
    blk = s[a:b]; blk = blk[blk.index('notes:'):]; blk = blk[:blk.index(']]') + 2]
    W = [(float(t), KEY[k]) for t, k in re.findall(r"\[([\d.]+),\s*'(\w+)'", blk)]
SONG = sorted({m for _, m in W})
# audio: decode with ffmpeg to 32 kHz mono, from 0.5 s before the start to 0.5 s after the end
ff = os.path.join(REPO, '..', 'Support', 'Tools', 'ffmpeg'); PAD = 0.5
raw = subprocess.run([ff, '-v', 'quiet', '-ss', str(start - PAD), '-t', str(end + 2 * PAD), '-i', media, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, dtype=np.float32).astype(float); S = spec(x); n = S.shape[1]
NF = 4096; HZ = SR / NF; TOL = 0.03; KS = range(1, 13)
def fft_new(t, g):
    Lw = int(max(0.03, min(g - 0.01, 0.1)) * SR); w = np.hanning(Lw); a = int((t - 0.005) * SR) - Lw; b = int((t + 0.005) * SR)
    Mpre = np.abs(np.fft.rfft(x[a:a + Lw] * w, NF)); Mpost = np.abs(np.fft.rfft(x[b:b + Lw] * w, NF))
    return np.sqrt(np.sqrt(np.maximum(0, Mpost ** 2 - Mpre ** 2))), Mpre < 0.15 * Mpre.max()
def at(new, clean, f):
    lo, hi = int(f * (1 - TOL) / HZ), int(np.ceil(f * (1 + TOL) / HZ)) + 1
    if hi >= len(new): return np.nan
    i = lo + int(np.argmax(new[lo:hi])); return new[i] if clean[i] else np.nan
def harm(new, clean, m, half=False):
    f0 = librosa.midi_to_hz(m); return np.array([at(new, clean, (k - 0.5 if half else k) * f0) if k * f0 < 5000 else np.nan for k in KS])
gap = lambda i: (W[i + 1][0] - W[i][0]) if i + 1 < len(W) else 0.3
FR = [fft_new(t + PAD, gap(i)) for i, (t, _) in enumerate(W)]
def scomb(t):   # 31 Hz-bin new energy at a written note, for the verify step
    c = int(round((t + PAD) * SR / HOP)); I = np.maximum(0, S[:, c + 1:c + 8].mean(1) - S[:, c - 5:c - 2].mean(1)); return I / (np.linalg.norm(I) + EPS)
SC = [scomb(t) for t, _ in W]
TRAIN = [i for i in range(len(W)) if gap(i) >= 0.15]
def learn(skip=None):
    wt, cb = {}, {}
    for m in SONG:
        J = [i for i in TRAIN if W[i][1] == m and i != skip]
        if not J: continue
        H = [harm(*FR[i], m) for i in J]; H = [h / np.nanmax(h) for h in H if np.isfinite(h).any() and np.nanmax(h) > 0]
        if H: wt[m] = np.nan_to_num(np.nanmedian(np.array(H), axis=0))
        C = np.median([SC[i] for i in J], axis=0); cb[m] = C / (np.linalg.norm(C) + EPS)
    return wt, cb
def name(new, clean, wt):
    sc = {}
    for m, w in wt.items():
        h = harm(new, clean, m); hh = harm(new, clean, m, True); ok = np.isfinite(h) & (w > 0.05)
        if ok.sum() < 2: continue
        sc[m] = float(np.sum(w[ok] * h[ok]) / np.sum(w[ok])) - (float(np.nanmean(hh)) if np.isfinite(hh).any() else 0)
    if not sc: return None, 0.0, []
    o = sorted(sc.values(), reverse=True); best = max(sc, key=sc.get); top = sorted(sc.items(), key=lambda kv: -kv[1])
    return best, (1.0 if len(o) < 2 else float(np.clip((o[0] - o[1]) / (abs(o[0]) + EPS), 0, 1))), top
AR = {}
for k, ar, m in re.findall(r"(\w+):\s*\{\s*ar:\s*'([^']+)'[^}]*?midi:\s*([\d.]+)", open(os.path.join(REPO, 'js/notes.js')).read()): AR.setdefault(float(m), ar)
nmf = lambda m: '%s %g' % (AR.get(m, '?'), m)
# (3) leave-one-out on the written notes
ok, bad = 0, []
for i, (t, m) in enumerate(W):
    wt, _ = learn(skip=i); nm, conf, _ = name(*FR[i], wt)
    if nm is not None and abs(nm - m) <= 0.3: ok += 1
    else: bad.append('%.3f %s as %s' % (t, nmf(m), nmf(nm) if nm is not None else 'none'))
print('\n%s | written notes %d (combs from %d with >= 150 ms) | leave-one-out right %d = %.0f%% -> %s' % (
    os.path.basename(media), len(W), len(TRAIN), ok, 100 * ok / len(W), 'PASS' if ok >= 0.9 * len(W) else 'FAIL'))
print('   wrong: ' + '; '.join(bad))
# (2) extra picks between the fixed written notes
WT, CB = learn(); KK = sorted(CB); CM = np.stack([CB[m] for m in KK])
def verify(c, L1):
    pre = S[:, c - 5:c - 2].mean(1); post = S[:, c + 1:c + 8].mean(1); occ = S[:, c - 25:c - 2].max(1)
    clean = occ < 0.15 * occ.max(); I = np.maximum(0, post - pre) * clean
    Cm = CM * clean[None, :]; nrm = np.linalg.norm(Cm, axis=1) + EPS; proj = (Cm @ I) / nrm; proj[nrm ** 2 < 0.3] = 0
    v = np.sqrt(I); Cs = np.sqrt(CM) * clean[None, :]; sc = (Cs @ v) / ((np.linalg.norm(Cs, axis=1) + EPS) * (np.linalg.norm(v) + EPS)); sc[nrm ** 2 < 0.3] = -1; j = int(np.argmax(sc))
    pk = sorted([b for b in range(1, NB - 1) if occ[b] >= occ[b - 1] and occ[b] > occ[b + 1] and occ[b] > 0.1 * occ.max()], key=lambda b: -occ[b])[:6]
    good = [(r, f) for r, f in ((20 * np.log10((post[b] + EPS) / (pre[b] + EPS)), int(np.argmax(np.diff(S[b, c - 4:c + 7])))) for b in pk) if r >= 2]
    if good: med = np.median([f for _, f in good]); g2 = [r for r, f in good if abs(f - med) <= 2]; nsim, rise = len(g2), float(np.mean(g2))
    else: nsim, rise = 0, 0.0
    click = float(20 * np.log10((np.median(S[:, c - 1:c + 3].max(1)) + EPS) / (np.median(pre) + EPS)))
    return dict(ratio=float((proj[j] / L1) ** 2), cos=float(sc[j]), nsim=nsim, rise=rise, click=click)
ons = [o - PAD for o in onsets(x) if o >= PAD - 0.1 and o <= len(x) / SR - 0.15]
cand = [o for o in ons if o > W[0][0] + 0.04 and min(abs(o - t) for t, _ in W) > 0.04]
ev = sorted([(t, 'w', m) for t, m in W] + [(o, 'o', None) for o in cand]); ring = None; L1 = None; EX = []; ALL = []
for k, (t, kind, m) in enumerate(ev):
    c = int(round((t + PAD) * SR / HOP))
    if kind == 'w': ring = m
    else:
        if ring not in CB or c - 26 < 0 or c + 9 > n: continue
        e = verify(c, L1); a_, b_ = A_(e, th), B_(e, th)
        if not (a_ or b_): continue
        g = ev[k + 1][0] - t if k + 1 < len(ev) else 0.3
        nm, conf, top = name(*fft_new(t + PAD, g), WT); how = 'other note' if a_ else 'same note again'
        if nm is None:
            if a_: continue
            nm, conf, top = ring, 1.0, [(ring, 1.0)]
        nxt = ev[k + 1][0] if k + 1 < len(ev) else t + 0.3
        EX.append(dict(t=t, m=nm, conf=conf, how=how, next=nxt, top=[m_ for m_, _ in top[:3]])); ring = nm; m = nm
    L1 = float(S[:, c + 1:c + 8].mean(1) @ CB[ring]) + EPS if ring in CB else L1
    ALL.append((t, ring, kind))
print('   extra verified picks: %d' % len(EX)); done = set()
for p in EX:   # tremolo: 3+ same-key events (written or extra) under 150 ms apart, holding this extra -> one mark
    if p['t'] in done: continue
    i = [a[0] for a in ALL].index(p['t']); lo = hi = i
    while lo > 0 and ALL[lo - 1][1] == p['m'] and ALL[lo][0] - ALL[lo - 1][0] < 0.15: lo -= 1
    while hi + 1 < len(ALL) and ALL[hi + 1][1] == p['m'] and ALL[hi + 1][0] - ALL[hi][0] < 0.15: hi += 1
    if hi - lo + 1 >= 3:
        R = ALL[lo:hi + 1]; done.update(a[0] for a in R); t0, t1 = R[0][0], R[-1][0]
        print('   TREMOLO %6.3f-%6.3f %s %d strokes (%d extra), %.1f per s: a mark on one note' % (t0, t1, nmf(p['m']), len(R), sum(a[2] == 'o' for a in R), (len(R) - 1) / max(t1 - t0, 1e-3)))
    else: print('   EXTRA  %6.3f %s %s conf %.2f' % (p['t'], nmf(p['m']), p['how'], p['conf']))
if OUT:   # times in pass time (0 = the version's start); choices best first
    json.dump(dict(media=os.path.basename(media), start=start, notes=src, made='tools/mirror2/real_v5.py', extras=[dict(
        t=round(p['t'], 3), label=p['how'], conf=round(p['conf'], 2), next=round(p['next'], 3), choices=[float(m) for m in p['top']]) for p in EX]),
        open(OUT, 'w'), ensure_ascii=False, indent=1)
