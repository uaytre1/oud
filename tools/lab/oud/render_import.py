# Render detected (imported) notes with Codex's strict pluck bank (render_balanced.py's bank format).
# Each note: the bank pluck with the nearest pitch (same string first), shifted to the note's exact pitch (the player's
# tuning); notes under the bank's range use the low-fa pluck shifted. Owner's ringing rule (oud-sound.md): a note rings
# until the SAME string is plucked again (cut in 15 ms). usage: render_import.py <bank dir> <notes.json> <low-fa.wav> <out.wav> [--clean]
# --clean (owner 2026-11-29: "each pluck sounds different ... a cleaner version"): one take per pitch and string (no
# round-robin), every note at the same loudness (first 200 ms), the nearest pitch on any string if the same string
# would need more than one half step of shifting.
import sys, json, numpy as np, soundfile as sf, librosa
bank_dir, nj, lowfa, out = sys.argv[1:5]; CLEAN = '--clean' in sys.argv
# --dyn <source audio>: every pluck matched by ear-weighted loudness over 0.3 s, then the real player's own strength at
# that note (his attack level against his median), limited to +-6 dB (owner 2026-11-29: "still doesn't sound balanced").
DYN = sys.argv[sys.argv.index('--dyn') + 1] if '--dyn' in sys.argv else None
bank, rate = sf.read(bank_dir + '/plucks.wav'); bank = bank if bank.ndim == 1 else bank[:, 0]
S = json.load(open(bank_dir + '/plucks.json'))['samples']
lf, lr = sf.read(lowfa); lf = lf if lf.ndim == 1 else lf[:, 0]; lf = librosa.resample(lf, orig_sr=lr, target_sr=rate) if lr != rate else lf
lf = lf * S[0]['weighted_rms'] / (np.sqrt(np.mean(lf[:int(.2 * rate)] ** 2)) + 1e-9)
N = json.load(open(nj))['notes']; OPEN = {1: 60, 2: 55, 3: 50, 4: 45, 5: 41}
PG, REF = {}, 0.05
if DYN:
    src, _ = librosa.load(DYN, sr=rate, mono=True); att = {}
    for n in N:
        i = int(n['t'] * rate); w = src[i:i + int(.08 * rate)]; att[round(n['t'], 3)] = 20 * np.log10(np.sqrt(np.mean(w ** 2)) + 1e-9) if len(w) else -99
    med = float(np.median([v for v in att.values() if v > -90])); PG = {k: v - med for k, v in att.items()}
starts = [int(n['t'] * rate) for n in N]; nxt = {}; choke = [None] * len(N)
for i in reversed(range(len(N))): s = N[i]['string']; choke[i] = nxt.get(s); nxt[s] = starts[i]
mix = np.zeros(starts[-1] + 5 * rate); cnt = {}; tail = 0
for n, a, c in zip(N, starts, choke):
    m = n['midi']
    if m < min(r['pitch'] for r in S) - 2: clip, src = lf, 41.0
    else:
        r = min(S, key=lambda r: ((abs(r['pitch'] - m) > 1.05) if CLEAN else (abs(r['pitch'] - m) > 2.5), r['course'] != n['string'], abs(r['pitch'] - m)))
        k = (r['pitch'], r['course']); pool = [q for q in S if (q['pitch'], q['course']) == k]
        r = (max(pool, key=lambda q: q.get('harmonics_after_db', 0)) if CLEAN else pool[cnt.get(k, 0) % len(pool)]); cnt[k] = cnt.get(k, 0) + 1
        clip, src = bank[r['offset']:r['offset'] + r['frames']], r['pitch']
    if abs(m - src) > 0.02: clip = librosa.resample(clip, orig_sr=rate, target_sr=rate * 2 ** ((src - m) / 12))
    if DYN:
        seg = librosa.effects.preemphasis(clip[:int(.3 * rate)], coef=0.6); lv = np.sqrt(np.mean(seg ** 2)) + 1e-9
        clip = clip * (REF / lv) * 10 ** (np.clip(PG.get(round(n['t'], 3), 0.0), -6, 6) / 20)
    elif CLEAN:   # same loudness for every note (the bank's level, first 200 ms)
        lv = np.sqrt(np.mean(clip[:int(.2 * rate)] ** 2)) + 1e-9; clip = clip * (S[0]['weighted_rms'] / lv)
    if c is not None and len(clip) > c - a:
        e = c - a; st = min(len(clip), e + int(.015 * rate)); clip = clip[:st].copy(); clip[e:] *= np.linspace(1, 0, st - e)
    mix[a:a + len(clip)] += clip; tail = max(tail, a + len(clip))
mix = mix[:tail + int(.1 * rate)]; mix *= min(1, .88 / np.abs(mix).max()); sf.write(out, mix, rate); print('wrote', out, '%.1f s' % (len(mix) / rate))
