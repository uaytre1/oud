"""Part I of the real exam (lead thinker, 2026-12-01): his plucks planted into real recordings at known times and names,
at the loudness real players use. Exact truth for the planted notes inside real ringing. Weakness, always stated: a
planted pluck is laid on top of the sound; a real stroke replaces it.

usage: python tools/lab/proof/plant_real.py plant <proof dir>      the copies (light: numpy and the renderer's resampler)
       python tools/lab/proof/plant_real.py analyze <proof dir> [<analyzer dir or commit>]   copy<k>.json beside each copy,
              in lock turns of 8 copies, 4 at a time, sleep 7 between turns (default analyzer: the live copy 07e4b2b)
       python tools/lab/proof/plant_real.py score <proof dir>      writes <proof dir>/part-i.md
Score (fixed): found = a written note within 40 ms; named right = its key within 30 cents of the sounded truth after the
copy's offset; named as the note before = found, not right, and the same key as the written note before it; missed.
Split by on/off the scale, within 150 ms or not, and the level against the host (0, -2, -6 dB).
Data private in <proof dir>/part-i/<recording>/ (copy<k>.wav, manifest.json).

Fixed before any run:
- Recordings: the open real ones (not in the sealed third of planted_run.py): owner-video1 and examples 18, 19, 26, 29,
  31, 32, 34, 35, 37, 38, 40, 41, and the owner's test videos 12 and 28 (31 and 33 of his four are examples 31 and 33);
  pilot-auto is example 31 and is left out. Readings: the live analyzer df83bc98af (library run, exam cache, samples.py).
- Source: his strict pluck bank only (pitch known exactly), the pluck nearest the target (same course first, within 2.5
  half steps), moved by resampling to the target pitch.
- Name: the target is an app key; 3 in 4 plants on the reading's scale (its pitch class within 0.3 of the scale's), 1 in
  4 deliberately off it; a draw of +-10 cents on top. Truth stored twice: sounded (key midi + the reading's offset +
  cents) and as the app key the clip should get (the key itself, in the clip's own key: the reading's offset includes its
  key shift). Also stored: on or off the reading's scale.
- Time: after a real written note by a gap drawn half from 60-150 ms and half from the recording's own gaps over 150 ms,
  with the next written note 60 ms or more later; never while a written note on the planted note's own string (course)
  is still ringing: no written note on that string in the 400 ms before.
- Loudness (lead, 2026-12-01): the plant's own partials (level_measure.py measure 5) set to the clip's middle level (the
  median over its written notes of the same measure, each at its own pitch) plus 0, -2 or -6 dB, in equal thirds (taken
  in turn), from job 2b's real alternation (about 2 dB at the median, 6 at the 90th).
- Counts (lead): 240 or more on the scale and 60 or more off it over 10 or more recordings; half of the on-scale plants
  within 150 ms after a real note: a quota per recording (9 on the scale within 150 ms, 9 on it later, 6 off it).
Printed with every planted score (lead): a planted pluck is laid on top of the playing and stops no string, so it is
harder to find and name than a played note; a fix must not get worse here, and a gain here is a sign, not a proof.
- Copies: plants 1.5 s and 10 written notes apart; up to 4 copies per recording; about 22 plants per recording.
"""
import json
import os
import re
import sys
import zlib

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import plant as PL  # noqa: E402
import planted_score as PS  # noqa: E402
import twin_score as TS  # noqa: E402
from level_measure import comb_power  # noqa: E402

SR = PL.SR
ST = TS.ST
LIB = os.path.join(ST, 'proof', 'library', 'df83bc98af')
RECS = {'owner-video1': (os.path.join(ST, 'exam', 'real', 'tuned', 'owner-video1__+0.wav'), None)}
for n in ('18', '19', '26', '29', '31', '32', '34', '35', '37', '38', '40', '41'):
    RECS['ex' + n] = (os.path.join(ST, 'examples', 'audio', n + '.wav'), os.path.join(LIB, 'ex' + n + '.json'))
for n in ('12', '28'):
    RECS['video' + n] = (os.path.join(ST, 'examples', 'audio', n + '.wav'), os.path.join(ST, 'review', '2026-11-30-four-videos', 'readings', f'video{n}-before.json'))
LEVELS = (0, -2, -6)
TARGET, MAX_COPIES = 24, 4      # per recording: 9 on the scale within 150 ms, 9 on it later, 6 off it (15 x: 270 and 90)
QUOTA = {(True, True): 9, (True, False): 9, (False, True): 3, (False, False): 3}


def reading(name):
    wav, res = RECS[name]
    if res is None:
        res = TS.exam_cache('df83bc98af', wav)
    return wav, res


def strings():
    src = open(os.path.join(REPO, 'js', 'notes.js')).read()
    return {m.group(1): int(m.group(2)) for m in re.finditer(r"(\w+)\s*:\s*\{[^}]*?string\s*:\s*(\d+)", src)}


def own(x, t, f0):
    a, b = int((t + 0.005) * SR), int((t + 0.06) * SR)
    return comb_power(x[max(0, a):max(0, b)], SR, f0)


def plant_one(name, proof):
    wav, resf = reading(name)
    out = os.path.join(proof, 'part-i', name)
    if os.path.exists(os.path.join(out, 'manifest.json')):
        return
    os.makedirs(out, exist_ok=True)
    rng = np.random.default_rng(zlib.crc32(('part-i ' + name).encode()))
    y = PL.load(wav)
    r = json.load(open(resf))
    M = {k: float(v) for k, v in r['midi'].items()}
    STR = strings()
    off = r['offset']
    N = r['notes']
    T = np.array([r['start'] + n[0] for n in N])
    K = [n[1] for n in N]
    keys = sorted((k for k in M if k in STR and 36 <= M[k] <= 69), key=lambda k: M[k])
    on_keys = [k for k in keys if PS.on_scale(r, M[k])]
    off_keys = [k for k in keys if not PS.on_scale(r, M[k])]
    bd = os.path.join(ST, 'takes', '2026-11-30-strict-plucks', 'bank')
    bank = PL.sources_bank(bd)
    for b, smp in zip(bank, json.load(open(os.path.join(bd, 'plucks.json')))['samples']):   # same order: add each pluck's course
        b['course'] = smp['course']
    gaps = np.diff(T)
    long_gaps = gaps[gaps > 0.15]

    def pick_source(m, s):
        c = [b for b in bank if abs(b['pitch'] - m) <= 2.5]
        if not c:
            return None
        return min(c, key=lambda b: (b['course'] != s, abs(b['pitch'] - m)))

    def place(g, s):
        ok = []
        for i in range(len(T) - 1):
            t = T[i] + g
            if t + 0.06 > T[i + 1]:
                continue
            prior = [j for j in range(len(T)) if t - 0.4 <= T[j] < t and STR.get(K[j]) == s]
            if prior:
                continue
            ok.append(i)
        return ok

    specs, tries = [], 0
    while len(specs) < TARGET * MAX_COPIES and tries < 4000:
        tries += 1
        offscale = rng.random() < 0.25
        pool = off_keys if offscale else on_keys
        if not pool:
            continue
        key = pool[rng.integers(len(pool))]
        s = STR[key]
        cents = float(rng.uniform(-10, 10))
        truth = M[key] + off + cents / 100
        src = pick_source(truth, s)
        if src is None:
            continue
        fast = rng.random() < 0.5
        g = float(rng.uniform(0.06, 0.15)) if fast or not len(long_gaps) else float(long_gaps[rng.integers(len(long_gaps))])
        hosts = place(g, s)
        if not hosts:
            continue
        i = hosts[rng.integers(len(hosts))]
        specs.append({'t': round(float(T[i] + g), 4), 'key': key, 'string': s, 'truth_midi': round(truth, 3), 'cents': round(cents, 1),
                      'on_scale': not offscale, 'gap_before': round(g, 4), 'fast': bool(fast), 'host': i, 'src': src})
    # copies: 1.5 s and 10 notes apart
    copies, used = [], {q: 0 for q in QUOTA}
    for sp in specs:
        q = (sp['on_scale'], sp['fast'])
        if used[q] >= QUOTA[q]:
            continue
        placed = False
        for c in copies:
            if all(abs(sp['t'] - o['t']) >= 1.5 and abs(sp['host'] - o['host']) >= 10 for o in c):
                if len(c) < TARGET:
                    c.append(sp); placed = True; break
        if not placed and len(copies) < MAX_COPIES:
            copies.append([sp]); placed = True
        used[q] += placed
        if sum(len(c) for c in copies) >= TARGET:
            break
    for n_, sp in enumerate(sorted((sp for c in copies for sp in c), key=lambda x: x['t'])):
        sp['level_vs_mid'] = int(LEVELS[n_ % 3])                 # equal thirds, in turn, after the plants are chosen
    # the clip's middle level: the median over its written notes of their own partials, 5-60 ms after the pick
    mid = float(np.median([own(y, T[i], 440 * 2 ** ((M[K[i]] + off - 69) / 12)) for i in range(len(T))]))
    plants = []
    for k, c in enumerate(copies):
        mix = y.copy()
        for sp in c:
            src = sp['src']
            clip = PL.fade(PL.resample(src['clip'], src['rate'], 2 ** ((sp['truth_midi'] - src['pitch']) / 12))[:int(0.415 * SR)])
            f0 = 440 * 2 ** ((sp['truth_midi'] - 69) / 12)
            pp = comb_power(clip[int(0.020 * SR):int(0.075 * SR)], SR, f0)       # the clip's pick is 15 ms in: 5-60 ms after it
            gain = np.sqrt(mid * 10 ** (sp['level_vs_mid'] / 10) / max(pp, 1e-20))
            a = int(round((sp['t'] - 0.015) * SR))
            if a < 0 or a + len(clip) > len(mix):
                continue
            mix[a:a + len(clip)] += gain * clip
            plants.append({k2: v for k2, v in sp.items() if k2 not in ('src', 'host')} | {'copy': k, 'host_key': K[sp['host']], 'source': src['src'],
                                                                                         'gain_db': round(20 * np.log10(gain), 1)})
        pk = np.abs(mix).max()
        sf.write(os.path.join(out, f'copy{k}.wav'), mix * (0.999 / pk if pk > 0.999 else 1), SR, subtype='PCM_16')
    json.dump({'name': name, 'audio': wav, 'result': resf, 'offset': off, 'maqam': r['maqam'], 'copies': len(copies), 'plants': plants},
              open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
    print(name, len(plants), 'plants in', len(copies), 'copies;', sum(p['on_scale'] for p in plants), 'on the scale,',
          sum(p['fast'] for p in plants), 'within 150 ms', flush=True)


def copies(proof):
    out = []
    for name in RECS:
        d = os.path.join(proof, 'part-i', name)
        if os.path.exists(os.path.join(d, 'manifest.json')):
            m = json.load(open(os.path.join(d, 'manifest.json')))
            out += [(name, k, os.path.join(d, f'copy{k}.wav')) for k in range(m['copies'])]
    return out


def analyze(proof, an):
    import subprocess
    import time
    sys.path.insert(0, HERE)
    import fast_check as FC
    an = FC.analyzer_dir(an)
    todo = [c for c in copies(proof) if not os.path.exists(c[2][:-4] + '.json')]
    for b in range(0, len(todo), 8):
        batch = todo[b:b + 8]
        subprocess.run([os.path.join(REPO, 'tools', 'lab', 'machine_lock.sh'), 'heavy', sys.executable, os.path.abspath(__file__), 'inner', proof, an,
                        ','.join(f'{n}:{k}' for n, k, _ in batch)], check=True)
        print(f'{min(b + 8, len(todo))}/{len(todo)} copies analysed', flush=True)
        time.sleep(7)


def inner(proof, an, spec):
    import concurrent.futures as cf
    import subprocess
    sys.path.insert(0, HERE)
    import fast_check as FC
    jobs = []
    for x in spec.split(','):
        n, k = x.rsplit(':', 1)
        jobs.append(os.path.join(proof, 'part-i', n, f'copy{k}.wav'))
    def one(w):
        out = w[:-4] + '.json'
        with open(out + '.part', 'w') as fo:
            p = subprocess.run(['nice', '-n', '15', 'node', 'tools/lab/analyze_recording.mjs', w], cwd=an, env=FC.env(), stdout=fo, stderr=subprocess.DEVNULL)
        if p.returncode == 0:
            os.replace(out + '.part', out)
        else:
            os.remove(out + '.part')
    with cf.ThreadPoolExecutor(4) as ex:
        list(ex.map(one, jobs))


def score(proof):
    rows = []
    for name in RECS:
        d = os.path.join(proof, 'part-i', name)
        mf = os.path.join(d, 'manifest.json')
        if not os.path.exists(mf):
            continue
        m = json.load(open(mf))
        for k in range(m['copies']):
            f = os.path.join(d, f'copy{k}.json')
            if not os.path.exists(f):
                continue
            res = json.load(open(f))
            Mk, T, K, _ = PS.notes_of(res)
            for p in m['plants']:
                if p['copy'] != k:
                    continue
                j = PS.judge(res, p['t'], p['truth_midi'])
                before = False
                if j['found'] and j['name'] != 'right':
                    i = int(np.argmin(np.abs(T - p['t'])))
                    before = i > 0 and K[i] == K[i - 1]
                rows.append({**p, 'rec': name, 'name': j['name'], 'found': j['found'], 'sure': j['sure'], 'before': before})
    head = '| set | plants | named right | named as the note before | other name or octave | missed | right and sure |\n|---|---|---|---|---|---|---|'
    def line(label, R):
        n = len(R)
        if not n:
            return f'| {label} | 0 | | | | | |'
        pc = lambda c: f"{100 * c / n:.1f}%"
        right = sum(r['name'] == 'right' for r in R); bef = sum(r['before'] for r in R); miss = sum(not r['found'] for r in R)
        return f"| {label} | {n} | {pc(right)} | {pc(bef)} | {pc(n - right - bef - miss)} | {pc(miss)} | {pc(sum(r['name'] == 'right' and r['sure'] for r in R))} |"
    on = [r for r in rows if r['on_scale']]
    out = ['# Part I: his plucks planted in real recordings (2026-12-01, second builder, private)', '',
           'Tool: `tools/lab/proof/plant_real.py` (rules in its first lines).', '',
           '**A planted pluck is laid on top of the playing and stops no string, so it is harder to find and name than a played note;',
           'a fix must not get worse here, and a gain here is a sign, not a proof.**', '', head, line('all plants', rows), line('ON the read scale (the line a fix is judged on)', on),
           line('OFF the read scale (cannot be written today)', [r for r in rows if not r['on_scale']]), '',
           '**On the read scale, by gap and by level**', '', head,
           line('within 150 ms after a real note', [r for r in on if r['fast']]), line('more than 150 ms', [r for r in on if not r['fast']])]
    out += [line(f"{lv:+d} dB against the clip's middle", [r for r in on if r['level_vs_mid'] == lv]) for lv in LEVELS]
    out += ['', '**On the read scale, per recording**', '', head] + [line(n, [r for r in on if r['rec'] == n]) for n in RECS]
    open(os.path.join(proof, 'part-i.md'), 'w').write('\n'.join(out) + '\n')
    print('\n'.join(out[:14]))


def main(argv):
    if len(argv) < 3:
        sys.exit(__doc__)
    cmd, proof = argv[1], os.path.abspath(argv[2])
    if cmd == 'plant':
        for name in RECS:
            plant_one(name, proof)
    elif cmd == 'analyze':
        analyze(proof, argv[3] if len(argv) > 3 else '07e4b2b')
    elif cmd == 'inner':
        inner(proof, argv[3], argv[4])
    elif cmd == 'score':
        score(proof)
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv)
