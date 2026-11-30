"""The library run: every recording we hold, read by one build of the analyzer, one table per build.

Owner, 2026-11-30: "all recordings of songs you have and takes can be run as tests, to measure how much better it has
become". All audio, results and tables are private (Support/State/proof/library*); only this tool is in git.

usage: python tools/lab/proof/library.py <list|analyze|table> <proof dir> [--commit <rev>] [--prev <hash>]
  list     the recordings found (and writes <proof dir>/library/recordings.json)
  analyze  a private copy of <rev>'s analyzer (default HEAD: js/upload-analyze.js, js/notes.js, analyze_recording.mjs,
           media/crepe-tiny.bin via git show) into <proof dir>/heads/<hash>/; then every recording without a cached
           result: the analyzer and the three kind-of-recording measures (tools/lab/video/cards.mjs --one), each
           recording as its own `tools/lab/machine_lock.sh heavy nice -n 15 ...`. Cache: <proof dir>/library/<hash>/.
           <hash> = sha1(js/upload-analyze.js + js/notes.js)[:10], as the exam names its cache.
  table    writes <proof dir>/library-<hash>.md and lines all builds up in <proof dir>/library.md;
           --prev <hash>: the build to compare with (same key within 40 ms = same; a note within 40 ms with another key =
           renamed; an old note with none within 40 ms = gone; a new note with none = new)

Recordings: his takes (exam/takes/*.m4a and the takes of Support/State/takes/oud-takes-20261128-1948.zip that are not
already there: whole Slowly takes, not single plucks; the pluck banks are left out), his videos and uploads (the
examples 16-42 and the uploaded audio and video not already among them, by original name), the players' recordings in
the repo's media/ that hold a song (hob-eih-player-4, hob-min-tihib-player-1, ahib-al-lail-solo; the "my-oud" files
are renders and are left out), and the pilots (review/2026-11-29-import-new*/song*/source.wav and
review/2026-11-29-import-pilot/recording.m4a).

Per recording: seconds, the key read (maqam, offset, shift), notes written, share sure, share where the sieve witness
names another note than the written one (its key more than 30 cents away, or none), the same for pyin, picks dropped,
lifts, notes per second, the three measures of the example cards (quietest tenth against the picks in dB; share of time
a pitch holds or grows with no pick; share of notes with fewer than 2 new partials), and the planted score when the
planted exam has run on that build. "Read badly as a whole" = the sieve disputes more than half of the names.
"""
import glob
import hashlib
import json
import os
import subprocess
import sys
import zipfile

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
ST = os.path.join(REPO, '..', 'Support', 'State')
TOOLS = os.path.join(REPO, '..', 'Support', 'Tools')


def inventory(proof):
    recs = []
    tk = sorted(glob.glob(os.path.join(ST, 'exam', 'takes', '*.m4a')))
    for f in tk:
        recs.append({'id': 'take-' + os.path.basename(f)[:-4], 'group': 'takes', 'path': f})
    have = {os.path.basename(f) for f in tk}
    z = os.path.join(ST, 'takes', 'oud-takes-20261128-1948.zip')
    zdir = os.path.join(proof, 'library', 'takes-zip')
    if os.path.exists(z):
        with zipfile.ZipFile(z) as Z:
            for n in Z.namelist():
                b = os.path.basename(n)
                if b.endswith('.m4a') and b not in have:
                    out = os.path.join(zdir, b)
                    if not os.path.exists(out):
                        os.makedirs(zdir, exist_ok=True)
                        with open(out, 'wb') as fo:
                            fo.write(Z.read(n))
                    recs.append({'id': 'take-' + b[:-4], 'group': 'takes (zip)', 'path': out})
    ex = os.path.join(ST, 'examples')
    names = set()
    for ln in open(os.path.join(ex, 'videos.tsv')):
        n, name = ln.rstrip('\n').split('\t')
        names.add(name.lower().split('-')[-1].replace(' 2', '').rsplit('.', 1)[0])
        recs.append({'id': 'ex' + n, 'group': 'videos', 'path': os.path.join(ex, 'audio', n + '.wav')})
    seen = set()
    for ln in open(os.path.join(ST, 'uploads', 'manifest.jsonl')):
        d = json.loads(ln)
        n = d['original_name']
        if not n.lower().endswith(('.mp4', '.mov', '.m4a', '.wav', '.mp3', '.aac')):
            continue
        k = n.lower().rsplit('.', 1)[0]
        if k in names or k in seen or not os.path.exists(d['saved_path']):
            continue
        seen.add(k)
        recs.append({'id': 'up-' + k[:24], 'group': 'uploads', 'path': d['saved_path']})
    for n in ('hob-eih-player-4', 'hob-min-tihib-player-1', 'ahib-al-lail-solo'):
        recs.append({'id': 'media-' + n, 'group': 'players (media/)', 'path': os.path.join(REPO, 'media', n + '.m4a')})
    for f in sorted(glob.glob(os.path.join(ST, 'review', '2026-11-29-import-new*', 'song*', 'source.wav'))):
        recs.append({'id': 'pilot-' + os.path.basename(os.path.dirname(f)), 'group': 'pilots', 'path': f})
    f = os.path.join(ST, 'review', '2026-11-29-import-pilot', 'recording.m4a')
    if os.path.exists(f):
        recs.append({'id': 'pilot-import', 'group': 'pilots', 'path': f})
    os.makedirs(os.path.join(proof, 'library'), exist_ok=True)
    json.dump(recs, open(os.path.join(proof, 'library', 'recordings.json'), 'w'), indent=1)
    return recs


def head_copy(proof, rev):
    git = lambda p: subprocess.run(['git', 'show', f'{rev}:{p}'], capture_output=True, cwd=REPO, check=True).stdout
    a, n = git('js/upload-analyze.js'), git('js/notes.js')
    h = hashlib.sha1(a + n).hexdigest()[:10]
    d = os.path.join(proof, 'heads', h)
    if not os.path.exists(os.path.join(d, 'tools', 'lab', 'analyze_recording.mjs')):
        for p, b in (('js/upload-analyze.js', a), ('js/notes.js', n), ('tools/lab/analyze_recording.mjs', git('tools/lab/analyze_recording.mjs')),
                     ('media/crepe-tiny.bin', git('media/crepe-tiny.bin'))):
            os.makedirs(os.path.dirname(os.path.join(d, p)), exist_ok=True)
            open(os.path.join(d, p), 'wb').write(b)
        open(os.path.join(d, 'REV'), 'w').write(subprocess.run(['git', 'rev-parse', '--short', rev], capture_output=True, text=True, cwd=REPO).stdout)
    return h, d


def env():
    e = dict(os.environ)
    e['PATH'] = os.path.join(TOOLS, 'pw', 'node', 'bin') + os.pathsep + TOOLS + os.pathsep + e['PATH']
    return e


def analyze(proof, rev):
    recs = inventory(proof)
    h, d = head_copy(proof, rev)
    cache = os.path.join(proof, 'library', h)
    os.makedirs(cache, exist_ok=True)
    lock = os.path.join(REPO, 'tools', 'lab', 'machine_lock.sh')
    todo = [r for r in recs if not os.path.exists(os.path.join(cache, r['id'] + '.json'))]
    print(f'build {h}: {len(todo)} of {len(recs)} recordings to analyse', flush=True)
    for k, r in enumerate(todo):
        out = os.path.join(cache, r['id'] + '.json')
        with open(out + '.part', 'w') as fo, open(os.path.join(cache, r['id'] + '.log'), 'w') as fe:
            p = subprocess.run([lock, 'heavy', 'nice', '-n', '15', 'node', 'tools/lab/analyze_recording.mjs', r['path']], cwd=d, env=env(), stdout=fo, stderr=fe)
        if p.returncode == 0:
            os.replace(out + '.part', out)
        else:
            os.remove(out + '.part')
        print(f"{k + 1}/{len(todo)} {r['id']} {'ok' if p.returncode == 0 else 'FAILED'}", flush=True)
    for r in recs:
        res, cm = os.path.join(cache, r['id'] + '.json'), os.path.join(cache, r['id'] + '.cards.json')
        if os.path.exists(res) and not os.path.exists(cm):
            with open(cm + '.part', 'w') as fo:
                p = subprocess.run([lock, 'heavy', 'nice', '-n', '15', 'node', os.path.join(REPO, 'tools', 'lab', 'video', 'cards.mjs'), '--one', r['path'], res,
                                    os.path.join(d, 'js', 'upload-analyze.js')], cwd=REPO, env=env(), stdout=fo, stderr=subprocess.DEVNULL)
            if p.returncode == 0:
                os.replace(cm + '.part', cm)
            else:
                os.remove(cm + '.part')
    print('ALLDONE', flush=True)


def row(r, res, cards):
    M = {k: float(v) for k, v in res['midi'].items()}
    N = res['notes']
    n = len(N)
    sure = sum(1 for x in N if not (len(x) > 3 and x[3] == 'g'))
    W = res.get('witnesses') or []
    def disp(who):
        k = 0
        for x, w in zip(N, W):
            o = w.get(who)
            if o is None or o not in M or abs(M[o] - M[x[1]]) > 0.3:
                k += 1
        return k / max(1, len(W))
    T = [x[0] for x in N]
    play = (T[-1] - T[0]) if n > 1 else 0
    return {'id': r['id'], 'group': r['group'], 'seconds': res.get('end', 0) + res.get('start', 0), 'maqam': res['maqam'],
            'offset': res['offset'], 'shift': res.get('shift'), 'notes': n, 'sure': sure / max(1, n), 'sieve_disputes': disp('sieve'),
            'pyin_disputes': disp('pyin'), 'dropped': res.get('dropped'), 'lifted': res.get('lifted'), 'nps': n / play if play else 0,
            'quiet_db': cards.get('quiet_db'), 'holds': cards.get('holds'), 'few_partials': cards.get('few_partials')}


def compare(old, new):
    def notes(res):
        return [(res['start'] + x[0], x[1]) for x in res['notes']]
    a, b = notes(old), notes(new)
    ta, tb = np.array([t for t, _ in a]), np.array([t for t, _ in b])
    same = renamed = gone = 0
    for t, k in a:
        near = [kb for (tb_, kb) in b if abs(tb_ - t) <= 0.04]
        if not near:
            gone += 1
        elif k in near:
            same += 1
        else:
            renamed += 1
    new_ = sum(1 for t, _ in b if not len(ta) or np.min(np.abs(ta - t)) > 0.04)
    return same, renamed, gone, new_


def table(proof, rev, prev):
    recs = json.load(open(os.path.join(proof, 'library', 'recordings.json')))
    h, d = head_copy(proof, rev)
    cache = os.path.join(proof, 'library', h)
    rows, cmp_ = [], []
    for r in recs:
        f = os.path.join(cache, r['id'] + '.json')
        if not os.path.exists(f):
            continue
        res = json.load(open(f))
        cm = os.path.join(cache, r['id'] + '.cards.json')
        rows.append(row(r, res, json.load(open(cm)) if os.path.exists(cm) else {}))
        if prev:
            g = os.path.join(proof, 'library', prev, r['id'] + '.json')
            if os.path.exists(g):
                cmp_.append((r['id'], compare(json.load(open(g)), res)))
    pc = lambda x: '-' if x is None else f'{100 * x:.0f}%'
    f1 = lambda x: '-' if x is None else f'{x:.1f}'
    out = [f'# Library run, build {h} ({open(os.path.join(d, "REV")).read().strip()})', '',
           'Tool: `tools/lab/proof/library.py` (rules in its first lines). Planted score: not run on this build yet.', '',
           '| recording | group | seconds (to the last note + 1 s) | key read (maqam, offset, shift) | notes | sure | sieve names another | pyin names another | dropped | lifted | notes/s | quiet floor vs picks, dB | pitch holds, no pick | < 2 new partials | read badly |',
           '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']
    for x in rows:
        bad = x['sieve_disputes'] > 0.5
        out.append(f"| {x['id']} | {x['group']} | {x['seconds']:.0f} | {x['maqam']}, {x['offset']}, {x['shift']} | {x['notes']} | {pc(x['sure'])} | "
                   f"{pc(x['sieve_disputes'])} | {pc(x['pyin_disputes'])} | {x['dropped']} | {x['lifted']} | {x['nps']:.2f} | {f1(x['quiet_db'])} | "
                   f"{pc(x['holds'])} | {pc(x['few_partials'])} | {'**yes**' if bad else ''} |")
    out += ['', '## By group and in all', '', '| group | recordings | seconds | notes | sure | sieve names another | pyin names another | read badly |', '|---|---|---|---|---|---|---|---|']
    for g in sorted({x['group'] for x in rows}) + ['all']:
        R = [x for x in rows if g == 'all' or x['group'] == g]
        nt = sum(x['notes'] for x in R)
        w = lambda k: sum(x[k] * x['notes'] for x in R) / max(1, nt)
        out.append(f"| {g} | {len(R)} | {sum(x['seconds'] for x in R):.0f} | {nt} | {pc(w('sure'))} | {pc(w('sieve_disputes'))} | {pc(w('pyin_disputes'))} | "
                   f"{sum(1 for x in R if x['sieve_disputes'] > 0.5)} |")
    if cmp_:
        S = np.sum([c for _, c in cmp_], axis=0)
        out += ['', f'## Against build {prev}', '', f'In all: same {S[0]}, renamed {S[1]}, gone {S[2]}, new {S[3]}.', '',
                '| recording | same | renamed | gone | new |', '|---|---|---|---|---|'] + [f'| {i} | {a} | {b} | {c} | {e} |' for i, (a, b, c, e) in cmp_]
    open(os.path.join(proof, f'library-{h}.md'), 'w').write('\n'.join(out) + '\n')
    # library.md: one line per build
    lines = []
    for f in sorted(glob.glob(os.path.join(proof, 'library-*.md'))):
        t = open(f).read().split('\n')
        allrow = next((l for l in t if l.startswith('| all |')), None)
        if allrow:
            lines.append(f"| {os.path.basename(f)[8:-3]} | {allrow[8:]}")
    open(os.path.join(proof, 'library.md'), 'w').write('# Library run: the builds lined up\n\nOne row per build (totals of `library-<hash>.md`).\n\n'
        '| build | recordings | seconds | notes | sure | sieve names another | pyin names another | read badly |\n|---|---|---|---|---|---|---|---|\n' + '\n'.join(lines) + '\n')
    print('\n'.join(out[:8]))
    return rows


def main(argv):
    args = argv[1:]
    rev, prev = 'HEAD', None
    if '--commit' in args:
        i = args.index('--commit'); rev = args[i + 1]; del args[i:i + 2]
    if '--prev' in args:
        i = args.index('--prev'); prev = args[i + 1]; del args[i:i + 2]
    if len(args) != 2:
        sys.exit(__doc__)
    cmd, proof = args
    proof = os.path.abspath(proof)
    if cmd == 'list':
        for r in inventory(proof):
            print(r['group'], r['id'], r['path'])
    elif cmd == 'analyze':
        analyze(proof, rev)
    elif cmd == 'table':
        table(proof, rev, prev)
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv)
