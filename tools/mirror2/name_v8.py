# Mirror 2 naming v8, clean module (docs/memory/songs-and-audio/mirror2.md "v7 and v8" and "v8 final"). Reads only.
# A pick is named only when independent witnesses agree; otherwise it is "unsure" and never added.
#  w1 sieve: exact partial frequencies (two FFTs 0.5 ms apart, energy mostly new), harmonic sieve in cents with the
#            octave check (as name_v6.py, its defaults);
#  w2 pyin:  Mirror's own pyin, 30 ms after the pick to the next pick (max 120 ms), nearest candidate key;
#  w3 rise:  the gate's own CQT measure (tools/verify_version.py level/rise1): a key's own pitch rises from before the
#            pick (-80..-10 ms) to after it (+20 ms to the next pick, max 100 ms); "top" = the candidate with the
#            largest rise.
# Leave-one-out done fully inside each fold (Codex review 2026-11-28): the player's tuning (both passes) and the
# candidate keys are rebuilt without the note under test.
# Front ends: song <tuned audio> <start> <dur> <notes .json | song .js:version[:pass]>
#             plucks <unzipped pluck folder>          (single plucks, key from string + fret)
#             takes <unzipped takes folder> <expected.json from tools/mirror2/take_expected.mjs>
#             extras <tuned audio> <start> <dur> <song .js:version[:pass]> <extras.json from real_v5.py>  (name extra picks)
# Output: one JSON line per note set with per-note witnesses, to stdout (score with name_v8_score.py).
import os, re, sys, json, glob, subprocess, numpy as np, librosa
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
KEY = {k: float(m) for k, m in re.findall(r"(\w+):\s*\{[^}]*?midi:\s*([\d.]+)", open(os.path.join(REPO, 'js/notes.js')).read())}
SR, PAD, N, D, HOP = 32000, 0.5, 8192, 16, 128
FF = os.path.join(REPO, '..', 'Support', 'Tools', 'ffmpeg')
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12); cents = lambda a, b: 1200 * np.log2(a / b)
def decode(path, start=0.0, dur=None):
    cmd = [FF, '-v', 'quiet', '-ss', str(max(0.0, start - PAD))] + (['-t', str(dur + 2 * PAD)] if dur else []) + ['-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, dtype=np.float32).astype(float)
    lead = int(round(min(PAD, start) * SR)) if start < PAD else int(PAD * SR)
    return np.concatenate([np.zeros(int(PAD * SR) - lead), x])   # time t is at sample (t + PAD) * SR
class Audio:
    def __init__(self, x):
        self.x = x; C = np.abs(librosa.cqt(x, sr=SR, hop_length=HOP, fmin=librosa.midi_to_hz(36), n_bins=108, bins_per_octave=24, filter_scale=0.5))
        self.Cdb = 20 * np.log10(C + 1e-6); self.ct = np.arange(C.shape[1]) * HOP / SR - PAD
    def level(self, m, lo, hi):
        b = int(round((m - 36) * 2)); rows = [k for k in (b - 1, b, b + 1) if 0 <= k < 108]; cols = (self.ct >= lo) & (self.ct < hi)
        return float(self.Cdb[rows][:, cols].max(axis=0).mean()) if rows and cols.any() else -120.0
    def rise(self, F, t, g): m = 69 + 12 * np.log2(F / 440.0); return self.level(m, t + 0.02, t + max(0.03, min(0.10, g))) - self.level(m, t - 0.08, t - 0.01)
    def peaks(self, t, g):
        x = self.x; L = int(np.clip(g - 0.025, 0.02, 0.08) * SR); w = np.hanning(L); a = int((t + PAD + 0.015) * SR); p = int((t + PAD - 0.005) * SR) - L
        if p < 0 or a + D + L > len(x): return np.array([]), np.array([])
        X1 = np.fft.rfft(x[a:a + L] * w, N); X2 = np.fft.rfft(x[a + D:a + D + L] * w, N); M = np.abs(X1); Mp = np.abs(np.fft.rfft(x[p:p + L] * w, N))
        k = np.arange(int(70 * N / SR), int(5000 * N / SR)); k = k[(M[k] > M[k - 1]) & (M[k] >= M[k + 1]) & (M[k] > M.max() * 10 ** (-45 / 20))]
        new = M[k] ** 2 - Mp[k] ** 2; keep = new > 0.3 * M[k] ** 2; k, new = k[keep], new[keep]
        dev = np.angle(X2[k] / X1[k]) - 2 * np.pi * k * D / N; dev = (dev + np.pi) % (2 * np.pi) - np.pi
        return (k / N + dev / (2 * np.pi * D)) * SR, new ** 0.25
    def pyin_f0(self, t, g):
        a = int((t + PAD + 0.03) * SR); b = int((t + PAD + max(0.045, min(g - 0.01, 0.12))) * SR)
        seg = self.x[max(0, a - 1024):b + 1024]
        if len(seg) < 2048: return np.nan
        f0, v, p = librosa.pyin(seg, fmin=70, fmax=1000, sr=SR, frame_length=2048, hop_length=128)
        f0 = f0[8:-8] if len(f0) > 16 else f0; f0 = f0[np.isfinite(f0)]
        return float(np.median(f0)) if len(f0) else np.nan
def f0_near(f, w, F, tol):
    if len(f) == 0: return np.nan
    kk = np.maximum(1, np.round(f / F)); ok = (np.abs(cents(f, kk * F)) < tol) & (kk <= 12)
    if ok.sum() < 2: return np.nan
    v, ww = (f / kk)[ok], w[ok]; o = np.argsort(v); cw = np.cumsum(ww[o]); return float(v[o][np.searchsorted(cw, cw[-1] / 2)])
KS = np.arange(1, 13, dtype=float)
def match(f, wn, F, mult):
    m = mult[mult * F < 5200]; c = np.min(np.abs(cents(f[:, None], m[None, :] * F)), axis=1); return float(np.sum(wn * np.exp(-(c / 15) ** 2)))
def sieve(f, w, F):
    wn = w / w.sum(); empty = sum(1 for k in range(1, 7) if 70 <= k * F <= 5000 and not np.any((np.abs(cents(f, k * F)) < 30) & (wn > 0.03)))
    return match(f, wn, F, KS) - match(f, wn, F, KS - 0.5) - 0.05 * empty
def analyse(notes, audios):
    """notes: dicts {a: audio id, t, g (s to the next pick), key, cand: [keys]}. Returns per-note witnesses."""
    PK = [audios[n['a']].peaks(n['t'], n['g']) for n in notes]; PY = [audios[n['a']].pyin_f0(n['t'], n['g']) for n in notes]
    F1 = [f0_near(*PK[j], hz(KEY[n['key']]), 80) for j, n in enumerate(notes)]
    def tune(skip, est, keys):
        out = {}
        tg = notes[skip].get('tg', 0)   # tuning group: one recording (a take, a song), or one session (his plucks)
        for m in keys:
            v = [est[j] for j in G[tg] if notes[j]['key'] == m and j != skip and np.isfinite(est[j])]; out[m] = float(np.median(v)) if v else np.nan
        off = [cents(out[m], hz(KEY[m])) for m in keys if np.isfinite(out[m])]; off = float(np.median(off)) if off else 0.0
        return {m: (out[m] if np.isfinite(out[m]) else hz(KEY[m]) * 2 ** (off / 1200)) for m in keys}
    G = {}
    for j, n in enumerate(notes): G.setdefault(n.get('tg', 0), []).append(j)
    res = []
    for i, n in enumerate(notes):
        cand = n['cand']; allk = sorted({notes[j]['key'] for j in G[n.get('tg', 0)]} | set(cand))
        T1 = tune(i, F1, allk); F2 = {j: f0_near(*PK[j], T1[notes[j]['key']], 40) for j in G[n.get('tg', 0)] if j != i}
        F2 = [F2.get(j, np.nan) for j in range(len(notes))]
        T = tune(i, F2, allk); T = {m: T[m] for m in cand}
        f, w = PK[i]; A = audios[n['a']]
        sv = max(cand, key=lambda m: sieve(f, w, T[m])) if len(f) >= 2 and cand else None
        py = min(cand, key=lambda m: abs(cents(PY[i], T[m]))) if np.isfinite(PY[i]) and cand else None
        rs = {m: A.rise(T[m], n['t'], n['g']) for m in cand}; top = max(rs, key=rs.get) if rs else None
        res.append({'t': round(n['t'], 3), 'key': n['key'], 'a': n['a'], 'g': round(n['g'], 3), 'sieve': sv, 'pyin': py, 'top': top,
                    'rise': {m: round(v, 1) for m, v in rs.items()}})
    return res
def song_notes(src):
    if src.endswith('.json'): return [(float(n[0]), n[1]) for n in json.load(open(src))['notes']]
    f, ver, *ps = src.split(':'); s = open(f).read(); a = s.find("\n    id: '%s'" % ver); a = s.index("id: '%s'" % ver) if a < 0 else a + 1; b = s.find("\n    id: '", a + 10); b = len(s) if b < 0 else b
    blk = s[a:b]; blk = blk[blk.index("id: '%s'" % ps[0]):] if ps else blk; blk = blk[blk.index('notes:'):]; blk = blk[:min(e for e in (blk.find(']]'), blk.find('] }')) if e >= 0) + 2]
    return [(float(t), k) for t, k in re.findall(r"\[([\d.]+),\s*'(\w+)'", blk)]
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'song':
        media, start, dur, src = sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
        W = song_notes(src); aud = {0: Audio(decode(media, start, dur))}
        notes = [{'a': 0, 't': t, 'g': (W[i + 1][0] - t) if i + 1 < len(W) else 0.3, 'key': k,
                  'cand': sorted({kk for j, (_, kk) in enumerate(W) if j != i}, key=lambda m: KEY[m])} for i, (t, k) in enumerate(W)]
        print(json.dumps({'set': os.path.basename(media) + ' ' + src.split(':')[-1], 'notes': analyse(notes, aud)}))
    elif mode == 'extras':
        # Extra picks (found and verified by tools/mirror2/real_v5.py) named by rule A. The written notes are the fixed
        # skeleton and give the player's tuning (all of them: an extra is not one of them, so nothing leaks).
        media, start, dur, src, ex = sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5], json.load(open(sys.argv[6]))['extras']
        W = song_notes(src); A = Audio(decode(media, start, dur)); keys = sorted({k for _, k in W}, key=lambda m: KEY[m])
        picks = sorted([t for t, _ in W] + [e['t'] for e in ex])
        g_of = lambda t: min([u - t for u in picks if u > t + 0.03] or [0.3])
        PKw = [A.peaks(t, g_of(t)) for t, _ in W]; F1 = [f0_near(*PKw[j], hz(KEY[k]), 80) for j, (_, k) in enumerate(W)]
        def tune_all(est, base):
            out = {m: [est[j] for j, (_, k) in enumerate(W) if k == m and np.isfinite(est[j])] for m in keys}
            return {m: (float(np.median(v)) if v else base[m]) for m, v in out.items()}
        T1 = tune_all(F1, {m: hz(KEY[m]) for m in keys}); F2 = [f0_near(*PKw[j], T1[k], 40) for j, (_, k) in enumerate(W)]; T = tune_all(F2, T1)
        out = []
        for e in ex:
            t = e['t']; g = g_of(t); f, w = A.peaks(t, g); py = A.pyin_f0(t, g)
            sv = max(keys, key=lambda m: sieve(f, w, T[m])) if len(f) >= 2 else None
            pn = min(keys, key=lambda m: abs(cents(py, T[m]))) if np.isfinite(py) else None
            rs = {m: round(A.rise(T[m], t, g), 1) for m in keys}; near = min(abs(t - u) for u, _ in W)
            ok = sv is not None and sv == pn and rs[sv] >= 5
            why = ('double find (%.0f ms from a written note)' % (near * 1000)) if near < 0.045 else \
                  'same note again (tremolo or re-pick: not added as a note)' if e['label'] != 'other note' else \
                  ('named' if ok else 'unsure (sieve %s, pyin %s, rise %s)' % (sv, pn, rs.get(sv) if sv else None))
            prev = max([(u, k) for u, k in W if u < t] or [(0, None)])
            out.append({'t': t, 'label': e['label'], 'g': round(g, 3), 'sieve': sv, 'pyin': pn, 'rise': rs.get(sv) if sv else None,
                        'name': sv if why == 'named' else None, 'why': why, 'prev': prev[1]})
        print(json.dumps({'set': os.path.basename(media) + ' extras', 'tuning_cents': {m: round(cents(T[m], hz(KEY[m]))) for m in keys}, 'extras': out}, ensure_ascii=False))
    elif mode == 'plucks':
        d = sys.argv[2]; OPEN = {1: 60, 2: 55, 3: 50, 4: 45, 5: 41, 6: 36}; NAT = {0: 0, 1: 2, 2: 3, 3: 4, 4: 5}
        BYM = {}
        for k, m in KEY.items(): BYM.setdefault(m, k)
        files = sorted(glob.glob(os.path.join(d, 'run1_s*_f*_*.wav'))); aud, notes = {}, []
        for i, fp in enumerate(files):
            p = re.search(r'run1_(s(\d)_f(\d)(_hf)?)_(?:down|up)_\d\.wav$', fp)
            if not p: continue
            s_, f_ = int(p.group(2)), int(p.group(3))
            m = 58.5 if p.group(1) == 's2_f2_hf' else 51.5 if p.group(1) == 's3_f1_hf' else OPEN[s_] + NAT[f_]
            k = BYM.get(m) or min(KEY, key=lambda q: abs(KEY[q] - m))
            x = decode(fp); env = np.sqrt(np.convolve(x ** 2, np.ones(32) / 32, 'same')); a0 = int(np.argmax(env > 0.1 * env.max())); lo = max(0, a0 - 160)
            t = (lo + int(np.argmax(np.diff(env[lo:a0 + int(0.15 * SR)])))) / SR - PAD
            aud[i] = Audio(x); notes.append({'a': i, 't': t, 'g': 0.3, 'key': k, 'tg': 'plucks'})
        keys = sorted({n['key'] for n in notes}, key=lambda m: KEY[m])
        for n in notes: n['cand'] = keys
        print(json.dumps({'set': 'his plucks', 'notes': analyse(notes, aud)}))
    elif mode == 'takes':
        d, exp = sys.argv[2], json.load(open(sys.argv[3])); aud, notes = {}, []
        for ai, (tid, e) in enumerate(sorted(exp.items())):
            j = json.load(open(os.path.join(d, tid + '.json'))); groups = e['groups']; heard = sorted(j.get('heard') or [], key=lambda h: h['t'])
            if not groups or not heard: continue
            # Slowly's own walk, stricter: a heard pick within 0.35 half step of the expected note confirms it (first pick
            # of a group); 3 misses then a match of the next note = a skip (the app offers Skip after 3 misses).
            wi, left, miss, conf = 0, groups[0]['picks'], 0, []
            for h in heard:
                if wi >= len(groups): break
                if abs(h['midi'] - groups[wi]['midi']) > 0.35 and miss >= 3 and wi + 1 < len(groups) and abs(h['midi'] - groups[wi + 1]['midi']) <= 0.35:
                    wi += 1; left = groups[wi]['picks']; miss = 0
                if abs(h['midi'] - groups[wi]['midi']) <= 0.35:
                    if left == groups[wi]['picks']: conf.append((h['t'], groups[wi]['key'], wi))
                    left -= 1
                    if left == 0:
                        wi += 1; miss = 0; left = groups[wi]['picks'] if wi < len(groups) else 0
                else: miss += 1
            if len(conf) < 2: continue
            x = decode(os.path.join(d, tid + '.m4a'))
            # the app's pick times carry the mic delay: remove the median shift to the recording's onsets (the gate's rule)
            ons = librosa.onset.onset_detect(y=x, sr=SR, hop_length=HOP, backtrack=False, delta=0.04, wait=3, units='time') - PAD
            ds = [float(ons[np.argmin(np.abs(ons - h['t']))] - h['t']) for h in heard if len(ons)]; ds = [v for v in ds if abs(v) < 0.2]
            sh = float(np.median(ds)) if ds else 0.0; ht = [h['t'] + sh for h in heard]
            aud[ai] = Audio(x); ek = sorted({g['key'] for g in groups}, key=lambda m: KEY[m])
            for t, k, gi in conf:
                t += sh; nxt = [u for u in ht if u > t + 0.03]; g = (min(nxt) - t) if nxt else 0.3
                # candidates = the whole version's keys (what the app knows; 2026-11-28 re-score: the first run used only
                # the other notes of the line, so a key played once in a 4-note line was never offered)
                cand = sorted(set(e['keys']) if e.get('keys') else {gg['key'] for q, gg in enumerate(groups) if q != gi}, key=lambda m: KEY[m])
                notes.append({'a': ai, 't': t, 'g': g, 'key': k, 'cand': cand, 'take': tid, 'tg': tid})
        out = analyse(notes, aud)
        for o, n in zip(out, notes): o['take'] = n['take']
        print(json.dumps({'set': 'his Slowly takes', 'notes': out}))
