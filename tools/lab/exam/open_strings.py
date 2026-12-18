"""Where are the open strings? (overnight queue A2 + A9, 2026-12-18; lab only, the reader is not changed.)
The oud has no frets: a pressed note lands a little differently each time, an open string does not. For every note the
reader wrote, its exact pitch (the f0 whose partials 1-6 hold most energy, 0.12 s after the pick); per note name, the
scatter of those pitches (cents, robust). Then for each move x of the note names (-5..+7 half steps) a score: how much
steadier the notes that would be open strings are than the pressed ones. x = 0: the reader's names already put the open
strings where a normal oud has them; x = 5: they sit a fourth higher, the names are 5 half steps too high.
Method from Support/State/upload-feedback/strings-from-sound (bench.py, the lead's), unchanged; two sets of open strings:
"top3" (strings 1-3: do sol re) and "full" (do sol re la fa do).
usage: python open_strings.py <hard dir> <reader version> [id ...]   (needs numpy and ffmpeg; reads the hard exam's cache)
"""
import sys, os, json, hashlib, subprocess, numpy as np

def load(p):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-vn', '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, '<f4').astype(float), 44100

hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def f0(x, sr, t, m, L=.12, span=.5):
    a = int(t * sr); s = x[a:a + int(L * sr)]
    if len(s) < int(L * sr) * .9: return None
    F = 1 << 17; S = np.abs(np.fft.rfft(s * np.hanning(len(s)), F)); best = None
    for c in np.arange(-span, span + .001, .01):
        f = hz(m + c); e = sum(np.log(S[int(round(f * h * F / sr))] + 1e-9) / h for h in range(1, 7) if f * h < 5000)
        if best is None or e > best[0]: best = (e, m + c)
    return best[1]

def scatter(x, sr, N, off):
    c = {}
    for i, (t, m) in enumerate(N):
        nx = N[i + 1][0] if i + 1 < len(N) else t + 1
        if nx - t < .15: continue
        v = f0(x, sr, t + .04, m + off, min(.14, nx - t - .04))
        if v: c.setdefault(round(m, 1), []).append(v)
    out = {}
    for m, v in c.items():
        v = np.array(v); n = len(v)
        if n < 3: continue
        d = np.abs(v - np.median(v)); d.sort(); out[m] = (n, 100 * 1.48 * float(np.median(d)) if n > 3 else 100 * 1.48 * float(d[1]))
    return out

CHAINS = {'top3': (60, 55, 50), 'full': (60, 55, 50, 45, 41, 36)}
def score(c, x, chain):
    op = [q + x for q in chain]; L = lambda s: np.log(max(s, 1.0) + 1.5)
    o = [(L(s), min(n, 12)) for m, (n, s) in c.items() if any(abs(m - q) < .15 for q in op)]
    p = [(L(s), min(n, 12)) for m, (n, s) in c.items() if not any(abs(m - q) < .15 for q in op)]
    if len(o) < 2 or len(p) < 2: return None
    a = lambda z: sum(u * w for u, w in z) / sum(w for _, w in z); return a(p) - a(o)

SOL = {'do': 0, 're': 2, 'mi': 4, 'fa': 5, 'sol': 7, 'la': 9, 'si': 11}
if __name__ == '__main__':
    H, ver, only = sys.argv[1], sys.argv[2], sys.argv[3:]
    for it in json.load(open(os.path.join(H, 'hard.json'))):
        if only and it['id'] not in only: continue
        a = os.path.join(H, 'audio', it['audio']); st = os.stat(a)
        r = json.load(open(os.path.join(H, 'cache', ver, hashlib.sha1(f'{a}|{st.st_size}|{round(st.st_mtime * 1000)}'.encode()).hexdigest()[:12] + '.json')))
        x, sr = load(a); c = scatter(x, sr, [(r['start'] + n[0], r['midi'][n[1]]) for n in r['notes'] if n[1]], r['offset'])
        need = (SOL[r['tonic']] - SOL[it['maqam'].split(' on ')[1].lower()]) % 12
        line = f"{it['id']:12s} reader {r['maqam']:16s} truth {it['maqam']:13s} tonic off by {need:2d}"
        for name, ch in CHAINS.items():
            S = sorted(((k, score(c, k, ch)) for k in range(-5, 8)), key=lambda z: -(z[1] if z[1] is not None else -9))
            s0 = dict(S).get(0); line += f" | {name}: best x {S[0][0]:+d} ({S[0][1]:.2f}, x=0 {s0 if s0 is None else round(s0, 2)})"
        print(line)
