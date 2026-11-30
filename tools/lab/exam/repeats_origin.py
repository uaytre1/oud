# Where do the repeats of an upload come from? (lead thinker's job 1, 2026-11-30; no change to js/upload-analyze.js)
# A "repeat" is a written note with the same name as the written note before it. The question: are they carried by the
# sound, or made by the analyzer's own windows?
# usage (Support/Tools/python-oud; ffmpeg on PATH):
#   repeats_origin.py gaps <out.md> <u1.json ...>         a: every repeat's gap to the note before, in frames (128 / 22050 s),
#                                                            beside the clip's pulse (the commonest gap between sure notes)
#   repeats_origin.py tape-make <wav> <dir> [secs]        b: the first <secs> s (20) at speed 1, 0.8 and 1.25 (a plain
#                                                            resample: the pitch moves with it); analyse each file with
#                                                            tools/lab/analyze_recording.mjs under tools/lab/machine_lock.sh heavy
#   repeats_origin.py tape <out.md> <dir> ...             b: a note at t (speed 1) "follows the tape" if a note is written
#                                                            at t / s within 15 ms at BOTH speeds (s = 0.8 and 1.25)
#   repeats_origin.py doubles <out.md> <reading.json ...>  pairs of written notes under 50 ms: same name and any name
#   repeats_origin.py truth <out.md> <name=kind:reading:truth> ...   c: written notes on exact truth (see the table head)
import json, os, sys, subprocess
from collections import Counter
FRAME = 128 / 22050


def written(r):
    """[(t, key, flag)] of a stored reading, absolute times"""
    return [(r['start'] + n[0], n[1], n[3] if len(n) > 3 else '') for n in r['notes'] if n[1]]


def pulse(W):
    """the commonest gap between consecutive sure notes, in 10 ms bins (gaps 80 ms - 1.2 s)"""
    S = [t for t, _, f in W if f != 'g']; G = [b - a for a, b in zip(S, S[1:]) if 0.08 <= b - a <= 1.2]
    if not G: return None
    c = Counter(round(g, 2) for g in G).most_common(1)[0][0]
    return c


def gaps(out, files):
    o = ['# Where the repeats come from: a. the gaps (stored readings, no audio)', '',
         'Repeat = the same name as the written note before. Gap in frames of 5.8 ms (128 / 22050 s). Pulse = the commonest',
         'gap between consecutive sure notes (10 ms bins, 80 ms - 1.2 s). First 20 s counted apart (the tape test uses those).', '',
         '| upload | notes | repeats (sure / unsure) | first 20 s: repeats (unsure) | pulse | repeat gaps as a share of the pulse: under 0.4 / 0.4-0.6 / 0.6-0.9 / 0.9-1.1 / over 1.1 |',
         '|---|---|---|---|---|---|']
    detail = []
    for f in files:
        r = json.load(open(f)); W = written(r); P = pulse(W); name = os.path.basename(f)[:-5]
        R = [(W[i][0] - W[i - 1][0], W[i]) for i in range(1, len(W)) if W[i][1] == W[i - 1][1]]
        first = [x for x in R if x[1][0] - r['start'] < 20]
        cls = Counter(('under 0.4' if g / P < 0.4 else '0.4-0.6' if g / P < 0.6 else '0.6-0.9' if g / P < 0.9 else '0.9-1.1' if g / P <= 1.1 else 'over 1.1') for g, _ in R) if P else Counter()
        o.append(f"| {name} | {len(W)} | {len(R)} ({sum(1 for _, w in R if w[2] != 'g')} / {sum(1 for _, w in R if w[2] == 'g')}) | {len(first)} ({sum(1 for _, w in first if w[2] == 'g')}) | "
                 f"{P * 1000:.0f} ms = {P / FRAME:.0f} frames | " + ' / '.join(str(cls[k]) for k in ('under 0.4', '0.4-0.6', '0.6-0.9', '0.9-1.1', 'over 1.1')) + ' |')
        fr = Counter(round(g / FRAME) for g, _ in R)
        detail.append(f"- {name}: repeat gaps in frames (count): " + ', '.join(f"{k}: {v}" for k, v in sorted(fr.items()) if k <= 200) + (f"; over 200: {sum(v for k, v in fr.items() if k > 200)}" if any(k > 200 for k in fr) else ''))
    o += ['', '### Every repeat gap, in frames', ''] + detail
    open(out, 'w').write('\n'.join(o) + '\n'); print('\n'.join(o))


def tape_make(wav, d, secs=20):
    os.makedirs(d, exist_ok=True); b = os.path.splitext(os.path.basename(wav))[0]
    for s in (1.0, 0.8, 1.25):   # asetrate: the same samples read s times faster (time / s, pitch * s); back to 44.1 kHz
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-t', str(secs), '-i', wav, '-ac', '1', '-af', f'aresample=44100,asetrate={44100 * s},aresample=44100',
                        f'{d}/{b}__x{s}.wav'], check=True)
        print(f'{d}/{b}__x{s}.wav')


def tape(out, d, names, stored):
    o = ['# b. The tape test: the first 20 s at speed 0.8 and 1.25 (pitch moves with it)', '',
         'A note written at t (speed 1) follows the tape if a note is written at t / s within 15 ms at BOTH speeds. Reading',
         'fixed before the run: 80% or more of the repeats follow = carried by the sound; 50% or fewer = made by the',
         "analyzer's own windows.", '',
         '| upload | reading at speed 1 | notes | follow | repeats | follow | unsure repeats | follow | sure non-repeats | follow |', '|---|---|---|---|---|---|---|---|---|---|']
    tot = Counter()
    for nm in names:
        R = {s: json.load(open(f'{d}/{nm}__x{s}.json')) for s in (1.0, 0.8, 1.25)}
        for lab, base in (('this cut', R[1.0]), ('stored (whole file)', json.load(open(stored[nm])) if nm in stored else None)):
            if base is None: continue
            W = [w for w in written(base) if w[0] < 20 - 0.05]
            def follows(t):
                return all(any(abs(x - t / s) <= 0.015 for x, _, _ in written(R[s])) for s in (0.8, 1.25))
            rows = [(W[i], i > 0 and W[i][1] == W[i - 1][1]) for i in range(len(W))]
            k = lambda sel: (len(sel), sum(1 for (w, _) in sel if follows(w[0])))
            A, Rp, U, S = k(rows), k([x for x in rows if x[1]]), k([x for x in rows if x[1] and x[0][2] == 'g']), k([x for x in rows if not x[1] and x[0][2] != 'g'])
            pc = lambda a: f"{a[1]} ({100 * a[1] / a[0]:.0f}%)" if a[0] else '-'
            o.append(f"| {nm} | {lab} | {A[0]} | {pc(A)} | {Rp[0]} | {pc(Rp)} | {U[0]} | {pc(U)} | {S[0]} | {pc(S)} |")
            if lab == 'this cut':
                for key, v in (('notes', A), ('rep', Rp), ('unsure', U), ('sure', S)): tot[key + 'n'] += v[0]; tot[key + 'f'] += v[1]
    pc = lambda key: f"{tot[key + 'f']} ({100 * tot[key + 'f'] / max(1, tot[key + 'n']):.0f}%)"
    o.append(f"| **both, this cut** | | {tot['notesn']} | {pc('notes')} | {tot['repn']} | {pc('rep')} | {tot['unsuren']} | {pc('unsure')} | {tot['suren']} | {pc('sure')} |")
    open(out, 'w').write('\n'.join(o) + '\n'); print('\n'.join(o))


def pair(T, W, tol=0.05):
    """one to one in time order, most pairs then least error (as tools/lab/exam/score.mjs pairs): {written index: true index}"""
    n, m = len(T), len(W); best = [[(0, 0.0, 0)] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        for j in range(m + 1):
            if not i and not j: continue
            c = (-1, 0, 0)
            if i: c = max(c, (best[i - 1][j][0], best[i - 1][j][1], 1))
            if j: c = max(c, (best[i][j - 1][0], best[i][j - 1][1], 2))
            if i and j and abs(T[i - 1] - W[j - 1]) <= tol: c = max(c, (best[i - 1][j - 1][0] + 1, best[i - 1][j - 1][1] - abs(T[i - 1] - W[j - 1]), 3))
            best[i][j] = c
    out = {}; i, j = n, m
    while i or j:
        h = best[i][j][2]
        if h == 3: out[j - 1] = i - 1; i -= 1; j -= 1
        elif h == 1: i -= 1
        else: j -= 1
    return out


def why_unsure(r, k, key):
    """as analyze(): sure = sieve and pyin witnesses name it and its rise is 5 dB or more, and not under midi 41"""
    M = r['midi']; w = (r.get('witnesses') or [None] * len(r['notes']))[k] or {}
    same = lambda a: a is not None and a in M and abs(M[a] - M[key]) <= 0.3
    name = same(w.get('sieve')) and same(w.get('pyin')); stroke = w.get('rise') is not None and w['rise'] >= 5
    if name and stroke: return 'low only' if M[key] < 41 else 'sure'
    return 'unsure: name and stroke' if not name and not stroke else 'unsure: name' if not name else 'unsure: stroke'


CATS = ['sure', 'unsure: name', 'unsure: stroke', 'unsure: name and stroke', 'low only']


def jskey(t):
    """the time as the detectors JSON names it (JavaScript's shortest form of the 4-decimal time)"""
    k = repr(float(f'{t:.4f}')); return k[:-2] if k.endswith('.0') else k


def truth_table(out, mats):
    """mats: [(material, label, reading.json, [true times], audio)]"""
    o = ['# c. Written notes on exact truth', '',
         'One to one in time order within 50 ms. Repeat = the same name as the written note before. Unsure because of the',
         'NAME = the sieve or pyin witness names another note; because of the STROKE = its rise is under 5 dB (both can hold);',
         '"low only" = sure by both but under midi 41 (the listener cannot hear it).', '',
         '| material | written notes | ' + ' | '.join(f'true, not repeat: {c}' for c in CATS[:4]) + ' | ' + ' | '.join(f'true, repeat: {c}' for c in CATS[:4]) + ' | ' + ' | '.join(f'FALSE, not repeat: {c}' for c in CATS[:4]) + ' | ' + ' | '.join(f'FALSE, repeat: {c}' for c in CATS[:4]) + ' | low only |',
         '|' + '---|' * 19]
    pairs_rows = []; agg = {}
    for mat, label, rf, T, audio in mats:
        r = json.load(open(rf)); N = [(r['start'] + n[0], n[1], k) for k, n in enumerate(r['notes']) if n[1]]; T = sorted(T)
        P = pair(T, [x[0] for x in N]); A = agg.setdefault(mat, {'n': 0, 'c': Counter(), 'pairs': 0, 'both': 0, 'one': 0, 'none': 0, 'det': Counter(), 'mingap': 9, 'files': 0})
        A['files'] += 1; A['n'] += len(N); A['mingap'] = min([A['mingap']] + [b - a for a, b in zip(T, T[1:]) if b - a > 1e-6])
        for j, (t, key, k) in enumerate(N):
            rep = j > 0 and N[j - 1][1] == key; cat = why_unsure(r, k, key)
            A['c'][('true' if j in P else 'FALSE', 'repeat' if rep else 'not repeat', cat)] += 1
        close = [(j - 1, j) for j in range(1, len(N)) if N[j][0] - N[j - 1][0] < 0.05]
        if close and audio:
            d = json.loads(subprocess.run([NODE, os.path.join(HERE, 'strokes_print.mjs'), 'detectors', audio, ','.join(f'{N[x][0]:.4f}' for c in close for x in c)],
                                          capture_output=True, text=True, check=True).stdout)
        for a_, b_ in close:
            A['pairs'] += 1; nt = (a_ in P) + (b_ in P); A['both' if nt == 2 else 'one' if nt == 1 else 'none'] += 1
            if audio: A['det'][f"{d.get(jskey(N[a_][0]), '?')} then {d.get(jskey(N[b_][0]), '?')}"] += 1
    for mat, A in agg.items():
        c = A['c']; cell = lambda tf, rp: ' | '.join(str(c[(tf, rp, x)]) for x in CATS[:4])
        o.append(f"| {mat} ({A['files']}) | {A['n']} | {cell('true', 'not repeat')} | {cell('true', 'repeat')} | {cell('FALSE', 'not repeat')} | {cell('FALSE', 'repeat')} | {sum(v for k, v in c.items() if k[2] == 'low only')} |")
        pairs_rows.append(f"| {mat} | {A['pairs']} | {A['both']} | {A['one']} | {A['none']} | {', '.join(f'{k}: {v}' for k, v in A['det'].most_common(6)) or '-'} | {A['mingap'] * 1000:.0f} ms |")
    o += ['', '## Pairs of written notes under 50 ms apart, and the smallest gap between two true strokes', '',
          '| material | pairs | both true | one true | neither | detectors of the first, then the second (within 30 ms) | smallest true gap |', '|---|---|---|---|---|---|---|'] + pairs_rows
    open(out, 'w').write('\n'.join(o) + '\n'); print('\n'.join(o))


HERE = os.path.dirname(os.path.abspath(__file__)); NODE = os.path.join(HERE, '..', '..', '..', '..', 'Support', 'Tools', 'pw', 'node', 'bin', 'node')


def doubles(out, files):
    """pairs of neighbouring written notes under 50 ms apart: same name, and any name (stored readings)"""
    o = ['| reading | notes | same-name pairs under 50 ms | any-name pairs under 50 ms | their gaps (ms) |', '|---|---|---|---|---|']; tot = Counter()
    for f in files:
        r = json.load(open(f)); W = written(r)
        same = [(round(1000 * (b[0] - a[0])), a[0]) for a, b in zip(W, W[1:]) if b[0] - a[0] < 0.05 and a[1] == b[1]]
        anyn = sum(1 for a, b in zip(W, W[1:]) if b[0] - a[0] < 0.05)
        tot['files'] += 1; tot['notes'] += len(W); tot['same'] += len(same); tot['any'] += anyn; tot['with'] += bool(same)
        if same or anyn: o.append(f"| {os.path.basename(f)[:-5]} | {len(W)} | {len(same)} | {anyn} | {', '.join(str(g) for g, _ in same[:12])} |")
    o.append(f"| **{tot['files']} readings** ({tot['with']} with a same-name pair) | {tot['notes']} | {tot['same']} | {tot['any']} | |")
    open(out, 'w').write('\n'.join(o) + '\n'); print('\n'.join(o[-12:]))


def keep(out, pairs_):
    """for every same-name double (under 50 ms) of a reading: keep the earlier, the later, or the stronger (the one the
    fixed reading kept)? Each choice's gaps to the written notes before and after, measured against the clip's pulse:
    the distance of each gap from the nearest multiple of half the pulse, summed (0 = both gaps on the pulse grid)."""
    o = ['| reading | doubles | best on the pulse: earlier / later / stronger (ties count for each) | mean off-grid ms: earlier / later / stronger | stronger = earlier / later |', '|---|---|---|---|---|']
    tot = Counter(); off = {'earlier': [], 'later': [], 'stronger': []}
    for before_f, after_f in pairs_:
        rb, ra = json.load(open(before_f)), json.load(open(after_f)); B, A = written(rb), [w[0] for w in written(ra)]; P = pulse(B) or 0.25; h = P / 2
        grid = lambda g: abs(g - round(g / h) * h)
        c = Counter(); n = 0; mine = {'earlier': [], 'later': [], 'stronger': []}
        for i in range(1, len(B)):
            a_, b_ = B[i - 1], B[i]
            if b_[0] - a_[0] >= 0.05 or a_[1] != b_[1]: continue
            n += 1; prev = B[i - 2][0] if i >= 2 else None; nxt = B[i + 1][0] if i + 1 < len(B) else None
            kept = 'earlier' if any(abs(x - a_[0]) < 0.002 for x in A) else 'later' if any(abs(x - b_[0]) < 0.002 for x in A) else None
            score = {}
            for nm, t in (('earlier', a_[0]), ('later', b_[0])):
                score[nm] = (grid(t - prev) if prev is not None else 0) + (grid(nxt - t) if nxt is not None else 0)
            if kept: score['stronger'] = score[kept]; c['stronger=' + kept] += 1
            best = min(score.values())
            for nm, v in score.items():
                off[nm].append(v); mine[nm].append(v)
                if v <= best + 1e-9: c[nm] += 1
        tot.update(c); tot['n'] += n
        if n: o.append(f"| {os.path.basename(before_f)[:-5]} | {n} | {c['earlier']} / {c['later']} / {c['stronger']} | " + ' / '.join(f"{1000 * sum(v) / max(1, len(v)):.0f}" for v in mine.values()) + f" | {c['stronger=earlier']} / {c['stronger=later']} |")
    m = lambda k: 1000 * sum(off[k]) / max(1, len(off[k]))
    o.append(f"| **all** | {tot['n']} | {tot['earlier']} / {tot['later']} / {tot['stronger']} | {m('earlier'):.0f} / {m('later'):.0f} / {m('stronger'):.0f} | {tot['stronger=earlier']} / {tot['stronger=later']} |")
    open(out, 'w').write('\n'.join(o) + '\n'); print('\n'.join(o[-3:]))


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'gaps': gaps(sys.argv[2], sys.argv[3:])
    elif cmd == 'tape-make': tape_make(sys.argv[2], sys.argv[3], float(sys.argv[4]) if len(sys.argv) > 4 else 20)
    elif cmd == 'tape':
        a = sys.argv[4:]; stored = dict(x.split('=') for x in a if '=' in x); tape(sys.argv[2], sys.argv[3], [x for x in a if '=' not in x], stored)
    elif cmd == 'keep': keep(sys.argv[2], [x.split('=') for x in sys.argv[3:]])   # before.json=after.json ...
    elif cmd == 'doubles': doubles(sys.argv[2], sys.argv[3:])
    elif cmd == 'truth': truth_table(sys.argv[2], json.load(open(sys.argv[3])))   # a JSON list of [material, label, reading, [times], audio]
