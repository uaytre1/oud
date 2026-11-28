# Mirror 2 NEXT step 3 (docs/memory/songs-and-audio/mirror2.md): find + verify (v3) + FFT naming (naming_v4) on a real
# recording, compared with a version's written notes. Reads only; writes nothing into songs.
# Limits and note shapes come from kill_test_v3.py on the owner's plucks (unchanged). Going through the recording in
# order: the first onset is the first pick; every later onset is verified against the note ringing (the last pick).
# Naming: FFT of the new energy in clean bins, among the song's own notes, window = up to the next onset (max 100 ms);
# pyin second opinion only when nothing else rings (unsure on disagreement). Same-note re-picks under 150 ms in a row
# (3 or more) are reported as ONE tremolo mark, never as notes.
# usage: python real_v5.py <plucks folder> <tuned audio> <start s> <end s, from the start> <notes: candidate .json | song .js:version>
import os, re, sys, json, runpy, subprocess, numpy as np, librosa
plucks, media, start, end, src = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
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
nearest = lambda m: int(np.argmin([abs(midi_of(p) - m) for p in positions]))
def verify(c, L1):
    pre = S[:, c - 5:c - 2].mean(1); post = S[:, c + 1:c + 8].mean(1); occ = S[:, c - 25:c - 2].max(1)
    clean = occ < 0.15 * occ.max(); I = np.maximum(0, post - pre) * clean
    Cm = COMB * clean[None, :]; nrm = np.linalg.norm(Cm, axis=1) + EPS; proj = (Cm @ I) / nrm; proj[nrm ** 2 < 0.3] = 0
    v = np.sqrt(I); Cs = np.sqrt(COMB) * clean[None, :]; sc = (Cs @ v) / ((np.linalg.norm(Cs, axis=1) + EPS) * (np.linalg.norm(v) + EPS)); sc[nrm ** 2 < 0.3] = -1; j = int(np.argmax(sc))
    pk = sorted([b for b in range(1, NB - 1) if occ[b] >= occ[b - 1] and occ[b] > occ[b + 1] and occ[b] > 0.1 * occ.max()], key=lambda b: -occ[b])[:6]
    good = [(r, f) for r, f in ((20 * np.log10((post[b] + EPS) / (pre[b] + EPS)), int(np.argmax(np.diff(S[b, c - 4:c + 7])))) for b in pk) if r >= 2]
    if good: med = np.median([f for _, f in good]); g2 = [r for r, f in good if abs(f - med) <= 2]; nsim, rise = len(g2), float(np.mean(g2))
    else: nsim, rise = 0, 0.0
    click = float(20 * np.log10((np.median(S[:, c - 1:c + 3].max(1)) + EPS) / (np.median(pre) + EPS)))
    return dict(ratio=float((proj[j] / L1) ** 2), cos=float(sc[j]), nsim=nsim, rise=rise, click=click)
NF = 4096
def by_fft(t, g):
    Lw = int(max(0.03, min(g - 0.01, 0.1)) * SR); w = np.hanning(Lw); a = int((t - 0.005) * SR) - Lw; b = int((t + 0.005) * SR)
    Mpre = np.abs(np.fft.rfft(x[max(0, a):a + Lw] * w[:len(x[max(0, a):a + Lw])], NF)); Mpost = np.abs(np.fft.rfft(x[b:b + Lw] * w, NF))
    new = np.sqrt(np.maximum(0, Mpost ** 2 - Mpre ** 2)); clean = Mpre < 0.15 * Mpre.max(); hz = SR / NF
    def at(f):
        lo, hi = int(f * 0.985 / hz), int(np.ceil(f * 1.015 / hz)) + 1; i = int(round(f / hz))
        return (np.sqrt(new[lo:hi].max()) if clean[i] else None) if hi < len(new) else None
    sc = {}
    for m in SONG:
        f0 = librosa.midi_to_hz(m); H = [v for v in (at(k * f0) for k in range(1, 13) if k * f0 < 5000) if v is not None]
        M = [v for v in (at((k - 0.5) * f0) for k in range(2, 13) if k * f0 < 5000) if v is not None]
        if len(H) >= 3: sc[m] = np.mean(H) - (np.mean(M) if M else 0)
    if not sc: return None, 0.0, 1.0
    o = sorted(sc.values(), reverse=True); best = max(sc, key=sc.get)
    conf = 1.0 if len(o) < 2 else float(np.clip((o[0] - o[1]) / (abs(o[0]) + EPS), 0, 1))
    return best, conf, float(np.sum(Mpre ** 2) / (np.sum(Mpost ** 2) + EPS))
def by_pyin(t):
    s0 = max(0, int((t - 0.1) * SR)); f0, vf, _ = librosa.pyin(x[s0:int((t + 0.2) * SR)], fmin=librosa.midi_to_hz(38), fmax=librosa.midi_to_hz(80), sr=SR, frame_length=2048, hop_length=128)
    tt = s0 / SR + np.arange(len(f0)) * 128 / SR; k = (tt >= t + 0.03) & (tt <= t + 0.12) & vf & np.isfinite(f0)
    if not k.any(): return None
    m = float(np.median(librosa.hz_to_midi(f0[k]))); return min(SONG, key=lambda q: abs(q - m))
ons = [o for o in onsets(x) if o >= PAD - 0.1 and o <= len(x) / SR - 0.15]; picks = []; ring = None; L1 = None
for i, tc in enumerate(ons):
    c = int(round(tc * SR / HOP)); g = (ons[i + 1] - tc) if i + 1 < len(ons) else 0.3
    if c - 26 < 0 or c + 9 > n: continue
    if ring is None: how, ok = 'first', True
    else:
        e = verify(c, L1); a_, b_ = A_(e, th), B_(e, th); ok = a_ or b_; how = 'other note' if a_ else 'same note again'
    if not ok: continue
    nm, conf, rg = by_fft(tc, g); unsure = False
    if nm is None:
        if how != 'same note again' or ring is None: continue
        nm, conf = ring, 1.0
    if rg < 0.01 and g >= 0.12:
        pv = by_pyin(tc); unsure = pv is not None and abs(pv - nm) > 0.3
    picks.append(dict(t=tc - PAD, m=nm, conf=conf, how=how, unsure=unsure)); ring = nm
    L1 = float(S[:, c + 1:c + 8].mean(1) @ COMB[nearest(nm)]) + EPS
# compare with the written notes: one to one, within 40 ms
used = set(); found = []
for wt, wm in W:
    best = min((k for k in range(len(picks)) if k not in used and abs(picks[k]['t'] - wt) <= 0.04), key=lambda k: abs(picks[k]['t'] - wt), default=None)
    if best is not None: used.add(best)
    found.append((wt, wm, best))
AR = {}
for k, ar, m in re.findall(r"(\w+):\s*\{\s*ar:\s*'([^']+)'[^}]*?midi:\s*([\d.]+)", open(os.path.join(REPO, 'js/notes.js')).read()): AR.setdefault(float(m), ar)
nmf = lambda m: '%s %g' % (AR.get(m, '?'), m)
hit = [f for f in found if f[2] is not None]; same = [f for f in hit if abs(picks[f[2]]['m'] - f[1]) <= 0.3]
print('\n%s | written notes %d | found %d (name agrees %d) | verified picks %d' % (os.path.basename(media), len(W), len(hit), len(same), len(picks)))
for wt, wm, k in found:
    if k is None:
        near = [o - PAD for o in ons if abs(o - PAD - wt) <= 0.04]
        print('   MISSED %6.3f %-4s (%s)' % (wt, nmf(wm), 'onset found, not verified' if near else 'no onset'))
    elif abs(picks[k]['m'] - wm) > 0.3: print('   NAME   %6.3f written %-4s heard %-4s conf %.2f%s' % (wt, nmf(wm), nmf(picks[k]['m']), picks[k]['conf'], ' unsure' if picks[k]['unsure'] else ''))
ex = [k for k in range(len(picks)) if k not in used]; k = 0
print('   extra verified picks: %d' % len(ex))
while k < len(ex):   # tremolo: 3+ same-note picks (extras or written) under 150 ms apart -> one mark
    p = picks[ex[k]]; run = [ex[k]]
    while run[-1] + 1 < len(picks) and picks[run[-1] + 1]['m'] == p['m'] and picks[run[-1] + 1]['t'] - picks[run[-1]]['t'] < 0.15: run.append(run[-1] + 1)
    j = ex[k] - 1
    while j >= 0 and picks[j]['m'] == p['m'] and picks[j + 1]['t'] - picks[j]['t'] < 0.15: run.insert(0, j); j -= 1
    if len(run) >= 3:
        t0, t1 = picks[run[0]]['t'], picks[run[-1]]['t']; print('   TREMOLO %6.3f-%6.3f %-4s %d strokes, %.1f per s (mark on one note, not notes)' % (t0, t1, nmf(p['m']), len(run), (len(run) - 1) / max(t1 - t0, 1e-3)))
        k += sum(1 for q in ex[k:] if q <= run[-1]); continue
    print('   EXTRA  %6.3f %-4s %-15s conf %.2f%s' % (p['t'], nmf(p['m']), p['how'], p['conf'], ' unsure (pyin disagrees)' if p['unsure'] else '')); k += 1
