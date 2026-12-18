"""The key from two witnesses, and the tuning in plain words (2026-12-18, Builder 1; lab only, the reader is not changed).
Witness 1 (open_strings.py): an open string lands on the same pitch every time, a pressed note does not (pitch scatter).
  It names a move x of the note names (-5..+7: the names are x half steps too high). Fragile because the open strings are a
  chain of fourths: x and x - 5 ("do sol re" against "fa do sol") score almost alike.
Witness 2 (here): where on the neck the notes lie. In first position an oud plays from its fifth course (fa) up to a fifth
  above its first string (do + 7 = sol): midi 41..67 on a normal oud. For a move x the range is 41 + x .. 67 + x in the reader's
  names; the share of the written notes inside it says whether the move puts the tune where a hand can play it.
The move is applied only when witness 1 names x != 0, beats x = 0, and witness 2 does not speak against it (its share at x is
not under its share at x = 0 by more than VETO). Otherwise no move: the reading stays as it is.
Tried and dropped (2026-12-18): an "open strings ring longer" witness (the decay of each note's partials): its best x changed
with every window setting (a 0.2, 0.25 or 0.3 s minimum gave three different answers on most items), so it is noise here.
The tuning in plain words: the oud sounds (reader offset + x) half steps away from a normal oud (the cause is not measured: a
tuned-down oud and a sped-up video sound the same). A move of 5 with the sound more than 1 half step HIGH is said as the open
strings sitting one string over (string 1 may be فا) and the rest as offset + x - 5: the pitches of the open strings cannot
tell "tuned up a fourth" from "one string over"; the words choose the one a hand can tune.
usage: python key_witness.py <hard dir> <reader version> [id ...] [--sep <video maker jobs dir>]
       python key_witness.py --list <items.json> [id ...]   (held-out recordings: [{id, audio, reading, true_x or null, midi_map}])
       python key_witness.py --one <audio> <reader result.json> [name] --json <out.json>   (the video maker: a hint line, never applied)
       --json: [{id, move, witness1, why, applied: false, tuning, line}]; line is empty when no move is named   (--sep: the voice-removed
       sound where the video maker has one, jobs/<song>/<rec>/read/1/oud.wav)
"""
import sys, os, json, hashlib, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from open_strings import load, scatter, score, CHAINS

VETO = 0.02
# the move the reader's names need (2026-12-18): the hard card's best key shift where the truth has notes (tihib, mohtar-r3,
# shakwai, rah); the confirmed home where it has a maqam only (abor: Saba on La; mohtar 1, 2, 4: Kurd on La, the same notes as
# recording 3; intahal-t: the teacher's sheet in Re). intahal (-2) comes from the oud measured 3.3 half steps low, which is
# NOT independent of witness 1. ayni: the truth is weak, not scored.
TRUE_X = {'tihib-whole': 0, 'abor': 5, 'mohtar-r3': 0, 'mohtar-r1': 0, 'mohtar-r2': 0, 'mohtar-r4': 0, 'shakwai': 5, 'rah': 0,
          'ayni': None, 'intahal': -2, 'intahal-t': 0}
SEP = {'mohtar-r1': 'mohtar/r1/read/1/oud.wav', 'mohtar-r2': 'mohtar/r2/read/1/oud.wav', 'mohtar-r3': 'mohtar/r3/read/1/oud.wav', 'mohtar-r4': 'mohtar/r4/read/1/oud.wav'}

MARGIN = float(os.environ.get('KW_MARGIN', 0.1))   # witness 1's best move must beat no move by this much
FULL = os.environ.get('KW_FULL', '1') == '1'           # and the full six-string chain must name the same move
HIGH = 3.0                                              # no move that makes the oud sound HIGH by this much (the فا case excepted)

def low_open(c, x):   # are the low courses (fa 41 or do 36, moved by x) played as steady open strings? then they are in reach
    return any(abs(m - (q + x)) < .15 and n >= 3 and sc <= 3 for m, (n, sc) in c.items() for q in (41, 36))

def neck(midis, x, low=False):
    m = np.array(midis); lo = (36 if low else 41) + x
    return float(np.mean((m >= lo - 0.3) & (m <= 67 + x + 0.3))) if len(m) else 0.

def best(c, chain):
    S = [(k, score(c, k, chain)) for k in range(-5, 8)]; S = [z for z in S if z[1] is not None]
    if not S: return None, None, None
    S.sort(key=lambda z: -z[1]); return S[0][0], S[0][1], dict(S).get(0)

def tuning(offset, x):   # how far the oud sounds from a normal one, and whether string 1 is read as فا
    t = (offset + x + 6) % 12 - 6
    return (t - 5, True) if x % 12 == 5 and t >= HIGH else (t, False)

def decide(c, midis, offset=0.):
    x1, s1, s0 = best(c, CHAINS['top3'])
    if x1 is None or x1 == 0: return 0, x1, 'witness 1 names no move'
    if s0 is not None and s1 - s0 < MARGIN: return 0, x1, f'witness 1 names {x1:+d} by only {s1 - s0:.2f} over no move'
    if FULL:
        xf = best(c, CHAINS['full'])[0]
        if xf != x1: return 0, x1, f'the six strings name {xf if xf is None else f"{xf:+d}"}, not {x1:+d}'
    t, fa = tuning(offset, x1)
    if t >= HIGH: return 0, x1, f'{x1:+d} would make the oud sound {t:.1f} half steps high'
    low = low_open(c, x1)
    if neck(midis, x1, low) < neck(midis, 0, low_open(c, 0)) - VETO: return 0, x1, f'the neck speaks against {x1:+d} ({neck(midis, x1, low):.2f} of the notes in reach, {neck(midis, 0, low_open(c, 0)):.2f} without a move)'
    return x1, x1, 'both witnesses'

def words(offset, x):
    t = offset + x; t = (t + 6) % 12 - 6; fa = False
    if x % 12 == 5 and 1 < t < 3:   # both are possible: a whole oud tuned up 1-3 half steps, or string 1 is فا (2026-12-18, اعبر)
        return f"either his oud sounds about {t:.0f} half steps high, or string 1 is فا and it sounds about {5 - t:.0f} half steps low (not told apart)"
    if x % 12 == 5 and t >= 3: t, fa = t - 5, True   # an oud is not tuned up 3 or more half steps: string 1 is فا (شكواي)
    s = 'his oud sounds like a normal oud' if abs(t) < 0.5 else f"his oud sounds about {abs(t):.0f} half step{'s' if round(abs(t)) != 1 else ''} {'low' if t < 0 else 'high'}"
    return s + ('; his open strings sit one string over (string 1 may be فا)' if fa else '')

if __name__ == '__main__':
    A = sys.argv[1:]; sep = A[A.index('--sep') + 1] if '--sep' in A else None
    if sep: i = A.index('--sep'); A = A[:i] + A[i + 2:]
    jout = A[A.index('--json') + 1] if '--json' in A else None
    if jout: i = A.index('--json'); A = A[:i] + A[i + 2:]
    if '--one' in A:   # one recording for the video maker: --one <audio> <reader result.json> [name]; a hint, never applied
        i = A.index('--one'); one = dict(id=A[i + 3] if len(A) > i + 3 else os.path.basename(A[i + 1]), audio=A[i + 1], reading=A[i + 2], true_x=None,
                                         midi_map=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'tools', 'lab', 'exam', 'midi.json'))
        import tempfile; tf = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump([one], tf); tf.close(); A = ['--list', tf.name]
    lst = A[A.index('--list') + 1] if '--list' in A else None
    if lst: i = A.index('--list'); A = A[:i] + A[i + 2:]
    H, ver, only = (A[0], A[1], A[2:]) if not lst else (None, None, A)
    right = wrong = moved_wrong = right1 = right0 = 0; J = []
    def items():   # the hard card, or --list <json>: [{id, audio, reading, true_x (null = unknown)}] for recordings it has not seen
        if lst:
            for it in json.load(open(lst)): yield it, it['audio'], json.load(open(it['reading']))
            return
        for it in json.load(open(os.path.join(H, 'hard.json'))):
            a = os.path.join(H, 'audio', it['audio']); st = os.stat(a)
            yield dict(it, true_x=TRUE_X.get(it['id'])), a, json.load(open(os.path.join(H, 'cache', ver, hashlib.sha1(f'{a}|{st.st_size}|{round(st.st_mtime * 1000)}'.encode()).hexdigest()[:12] + '.json')))
    for it, a, r in items():
        if only and it['id'] not in only: continue
        if 'midi' not in r: r['midi'] = json.load(open(it['midi_map']))   # a reading made outside the exam: the app's key -> midi map
        src = os.path.join(sep, SEP[it['id']]) if sep and it['id'] in SEP and os.path.exists(os.path.join(sep, SEP[it['id']])) else a
        x, sr = load(src); N = [(r['start'] + n[0], r['midi'][n[1]]) for n in r['notes'] if n[1]]
        midis = [r['midi'][n[1]] for n in r['notes'] if n[1] and (len(n) < 4 or n[3] != 'g')]
        use, x1, why = decide(scatter(x, sr, N, r['offset']), midis, r['offset'])
        tx = it.get('true_x')
        tw = words(r['offset'], use if use else (x1 or 0))
        J.append(dict(id=it['id'], move=use, witness1=x1, why=why, applied=False, tuning=words(r['offset'], use),
                      line=(f"Key check (not applied): the notes may be {abs(use)} half steps {'too high' if use > 0 else 'too low'}; {tw}. Check by ear." if use else '')))
        if tx is not None:
            right += use == tx; wrong += use != tx; moved_wrong += use != 0 and use != tx; right1 += x1 == tx; right0 += tx == 0
        ok = '?' if tx is None else ('RIGHT' if use == tx else 'WRONG')
        print(f"{it['id'][:40]:11s} true {'?' if tx is None else f'{tx:+d}'} | witness 1 {'none' if x1 is None else f'{x1:+d}'} | move {use:+d} {ok} ({why}) | {words(r['offset'], use)}" + (' [voice removed]' if src != a else ''))
    if jout: json.dump(J, open(jout, 'w'), ensure_ascii=False, indent=1)
    print(f'right {right} of {right + wrong} (wrong moves {moved_wrong}); witness 1 alone {right1}; no move at all {right0}')
