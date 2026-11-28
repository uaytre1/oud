# Mirror 2 NEXT step 1 (docs/memory/songs-and-audio/mirror2.md): name the note of a verified pick.
# Runs kill_test_v3.py unchanged (same answer key, same limits chosen on the train half), then names each verified pick
# of the TEST half. The next pick is taken to come one gap later, so the sound is cut at t + gap.
# Plan change (Fable + owner, 2026-11-28; pyin alone named 54% on the gap >= 120 ms picks, FFT 98% on the same picks):
#  EVERY verified pick: 4096 FFT of the new energy (after - before, same window length, at most the gap) in clean bins
#    only; each song note scores mean sqrt(energy at its harmonics) - mean sqrt(energy half way between) (octave check).
#  If the FFT finds no clean partials and the pick was verified as "same note again", it is the ringing note (as in v3).
#  Second opinion: when nothing else rings at the pick (before-energy < -20 dB of after) and the gap is >= 120 ms,
#    Mirror's own pyin (midi 38-80, frame 2048, median 30-120 ms); if it disagrees, the pick is "unsure" (not a name).
#  Scored strictly: an unsure pick counts as not right.
# usage: python naming_v4.py <unzipped record-oud folder>
import os, sys, runpy, numpy as np, librosa
G = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kill_test_v3.py'), run_name='v3')
SR, W, positions, midi_of, mix, th, A_, hits = G['SR'], G['W'], G['positions'], G['midi_of'], G['mix'], G['th'], G['A_'], G['hits']
pairs, same, te2 = G['pairs'], G['same'], G['te2']; NF = 4096; EPS = 1e-12
def cut(x, t, g): y = x.copy(); y[int((t + g) * SR):] = 0; return y
def by_pyin(x, t, cand):
    s = max(0, int((t - 0.1) * SR)); seg = x[s:int((t + 0.2) * SR)]
    f0, vf, _ = librosa.pyin(seg, fmin=librosa.midi_to_hz(38), fmax=librosa.midi_to_hz(80), sr=SR, frame_length=2048, hop_length=128)
    tt = s / SR + np.arange(len(f0)) * 128 / SR; k = (tt >= t + 0.03) & (tt <= t + 0.12) & vf & np.isfinite(f0)
    if not k.any(): return None
    m = float(np.median(librosa.hz_to_midi(f0[k]))); return min(cand, key=lambda q: abs(midi_of(q) - m))
def by_fft(x, t, g, cand):
    Lw = int(min(g - 0.01, 0.1) * SR); w = np.hanning(Lw); a = int((t - 0.005) * SR) - Lw; b = int((t + 0.005) * SR)
    Mpre = np.abs(np.fft.rfft(x[a:a + Lw] * w, NF)); Mpost = np.abs(np.fft.rfft(x[b:b + Lw] * w, NF))
    new = np.sqrt(np.maximum(0, Mpost ** 2 - Mpre ** 2)); clean = Mpre < 0.15 * Mpre.max(); hz = SR / NF
    def at(f):
        lo, hi = int(f * 0.985 / hz), int(np.ceil(f * 1.015 / hz)) + 1; i = int(round(f / hz))
        return (np.sqrt(new[lo:hi].max()) if clean[i] else None) if hi < len(new) else None
    best, bs = None, -np.inf
    for q in cand:
        f0 = librosa.midi_to_hz(midi_of(q)); H = [at(k * f0) for k in range(1, 13) if k * f0 < 5000]; M = [at((k - 0.5) * f0) for k in range(2, 13) if k * f0 < 5000]
        H = [v for v in H if v is not None]; M = [v for v in M if v is not None]
        if len(H) < 3: continue
        s = np.mean(H) - (np.mean(M) if M else 0)
        if s > bs: best, bs = q, s
    return best, float(np.sum(Mpre ** 2) / (np.sum(Mpost ** 2) + EPS))
res = []
for r in te2:
    h = hits(r, th)
    if not h: continue
    e = h[0]; a, sa, b, sb = pairs[r['pid'] - 1] if r['kind'] == 'diff' else same[r['pid'] - 41]
    cand = [positions[j] for j in r['cset']]; ringing = positions[r['cset'][1]]
    x = cut(mix(W[(a, sa)], W[(b, sb)], r['g'], r['lv']), e['t'], r['g'])
    nm, ring = by_fft(x, e['t'], r['g'], cand); how = 'fft'; unsure = False
    if nm is None and not A_(e, th): nm = ringing; how = 'same'
    if nm is not None and how == 'fft' and ring < 0.01 and r['g'] >= 0.12:
        pv = by_pyin(x, e['t'], cand); how = 'fft+pyin'
        if pv is not None and abs(midi_of(pv) - midi_of(nm)) > 0.3: unsure = True
    ok = (not unsure) and nm is not None and abs(midi_of(nm) - midi_of(r['b'])) <= 0.3
    res.append(dict(g=r['g'], lv=r['lv'], kind=r['kind'], how=how, ok=ok, unsure=unsure, wrong=(not ok) and not unsure))
pc = lambda rows: '%3.0f%% (%d)' % (100 * np.mean([q['ok'] for q in rows]), len(rows)) if rows else '  -    '
print('\nNAMING (test half, verified picks, right among 7 song-like notes):')
for g in G['GAPS']:
    R = [q for q in res if q['g'] == g]
    print('   gap %3d ms: all %s | other note loud %s soft %s | same note %s' % (g * 1000, pc(R), pc([q for q in R if q['kind'] == 'diff' and q['lv'] == 1]), pc([q for q in R if q['kind'] == 'diff' and q['lv'] < 1]), pc([q for q in R if q['kind'] == 'same'])))
R = [q for q in res if q['g'] >= 0.1]; print('PASS MARK (gaps >= 100 ms, 90%%): %s -> %s' % (pc(R), 'PASS' if np.mean([q['ok'] for q in R]) >= 0.9 else 'FAIL'))
print('   of those: unsure %d, wrong %d | all gaps: %s' % (sum(q['unsure'] for q in R), sum(q['wrong'] for q in R), pc(res)))
print('by method: %s' % ', '.join('%s %s' % (k, pc([q for q in res if q['how'] == k])) for k in ('fft', 'fft+pyin', 'same')))
for lv, nm in ((1, 'loud'), (0.25, 'soft')): print('   gaps >= 100 ms, %s: %s' % (nm, pc([q for q in R if q['lv'] == lv])))
