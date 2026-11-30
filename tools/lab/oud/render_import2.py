# Render detected notes with a pluck bank so it sounds played, not cut (owner, 2026-11-30: "the cuts sound kind of rough
# ... I want it to sound like actually someone playing"). Experiment next to render_import.py; his ear decides.
# Differences: (1) every fade is a smooth curve; (2) the same note picked again on its string is NOT cut: the old sound
# dips about 9 dB in 15 ms and fades under the new pick (measured on his own fast picks, oud-sound.md F1/F2);
# (3) another note on the same string fades in 30 ms from just before the new pick (the finger moved); (4) a pick
# closer than 0.12 s to the last one on that string starts 10 ms into the sample at 85% (no machine gun);
# (5) --dyn: each note as loud as the player played it (its level in the recording against the median, at most +-6 dB).
# Since build 2026-11-30.11 the default is "ring 2", the sound he chose (owner, 2026-11-30: "ring 2 sounds much smoother
# ... two sounds best"): another note on the same string fades the old one over 140 ms instead of 30 ms (notes ring under
# each other), and the six open strings answer every note (ring.py). --dry: the joins as before (30 ms) and no open
# strings, so older comparisons can be repeated.
# usage: render_import2.py <bank dir> <notes.json> <low-fa.wav> <out.wav> [--dyn] [--dry]   notes: {t, midi, string, level?}
import sys, os, json, numpy as np, soundfile as sf, librosa
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pluck_start import trim   # every clip from 10 ms before its attack (pluck_start.py), as the site's bank
import ring
bank_dir, nj, lowfa, out = sys.argv[1:5]; DYN = '--dyn' in sys.argv; DRY = '--dry' in sys.argv
MOVE = .030 if DRY else .140   # another note on the same string: how long the old one takes to fade
bank, rate = sf.read(bank_dir + '/plucks.wav'); bank = bank if bank.ndim == 1 else bank[:, 0]
S = json.load(open(bank_dir + '/plucks.json'))['samples']; LOWEST = min(r['pitch'] for r in S)
lf, lr = sf.read(lowfa); lf = lf if lf.ndim == 1 else lf[:, 0]; lf = librosa.resample(lf, orig_sr=lr, target_sr=rate) if lr != rate else lf
lf = lf * S[0]['weighted_rms'] / (np.sqrt(np.mean(lf[:int(.2 * rate)] ** 2)) + 1e-9); lf = trim(lf, rate)
N = sorted(json.load(open(nj))['notes'], key=lambda n: n['t'])
lv = [n['level'] for n in N if n.get('level') is not None]; med = float(np.median(lv)) if lv else 0.0
curve = lambda n: 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, max(2, n)))            # 1 -> 0, smooth
voices = []; last = {}; cnt = {}
for n in N:
    m, s, a = n['midi'], n['string'], int(n['t'] * rate)
    if m < LOWEST - 2: clip, src = lf, 41.0
    else:
        r = min(S, key=lambda r: (abs(r['pitch'] - m) > 2.5, r['course'] != s, abs(r['pitch'] - m)))
        k = (r['pitch'], r['course']); pool = [q for q in S if (q['pitch'], q['course']) == k]
        r = pool[cnt.get(k, 0) % len(pool)]; cnt[k] = cnt.get(k, 0) + 1; clip, src = trim(bank[r['offset']:r['offset'] + r['frames']], rate), r['pitch']
    if abs(m - src) > 0.02: clip = librosa.resample(clip, orig_sr=rate, target_sr=rate * 2 ** ((src - m) / 12))
    clip = clip.copy(); g = 1.0
    if DYN and n.get('level') is not None: g *= 10 ** (float(np.clip(n['level'] - med, -6, 6)) / 20)
    prev = last.get(s)
    if prev is not None:
        pv = voices[prev]; e = a - pv['a']
        if a - pv['a'] < int(.12 * rate): clip = clip[int(.010 * rate):]; clip[:48] *= np.linspace(0, 1, 48); g *= 0.85
        if e < len(pv['x']):
            if abs(pv['m'] - m) < 0.3:                                    # the same note again: dip, then fade under the new pick
                d = int(.015 * rate); f = int(.25 * rate); env = np.ones(len(pv['x']) - e)
                dip = 1 - 0.65 * (1 - curve(d)); env[:d] = dip[:len(env[:d])]; tail = 0.35 * curve(f); env[d:d + f] = tail[:len(env[d:d + f])]; env[d + f:] = 0
                pv['x'][e:] *= env
            else:                                                         # another note on this string: the finger moved
                b = max(0, e - int(.005 * rate)); f = int(MOVE * rate); env = np.zeros(len(pv['x']) - b); c = curve(f); env[:f] = c[:len(env[:f])]
                pv['x'][b:] *= env
    voices.append({'a': a, 'x': clip * g, 'm': m}); last[s] = len(voices) - 1
end = max(v['a'] + len(v['x']) for v in voices); mix = np.zeros(end + int(.1 * rate))
for v in voices: mix[v['a']:v['a'] + len(v['x'])] += v['x']
if not DRY: mix = ring.ring(mix, rate, ring.tuning([n['midi'] for n in N]))
mix *= min(1, .88 / np.abs(mix).max()); sf.write(out, mix, rate); print('wrote', out, '%.1f s' % (len(mix) / rate))
