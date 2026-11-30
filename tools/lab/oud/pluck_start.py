# Where a pluck starts: one rule for every tool that plays the owner's plucks (web_bank.py for the site's bank,
# render_import2.py, tools/lab/exam/make_exam.py). Measured 2026-11-30 (the gate, from the exam's error table): some
# takes reach half their peak 134-136 ms after their file starts, so a note played with them sounds late, and the exam's
# truth time was early for every note they play.
# Rule: the attack = the first 2 ms frame whose level (its largest |sample|) reaches half of the clip's peak level within
# its first 0.4 s; the clip is used from 10 ms before that frame, with a 3 ms fade-in when anything was cut. Nothing
# else about a clip changes (no gain, no re-grading).
# usage (a table of every sample): python pluck_start.py <bank dir> [<bank dir> ...]   (plucks.wav + plucks.json)
import sys, json, numpy as np

def attack(clip, rate):
    """(attack frame start in samples, samples to cut) for one clip"""
    f = max(1, int(round(0.002 * rate))); n = min(len(clip), int(0.4 * rate)) // f
    if n < 1: return 0, 0
    lv = np.abs(np.asarray(clip[:n * f], dtype=float)).reshape(n, f).max(axis=1)
    a = int(np.argmax(lv >= 0.5 * lv.max())) * f
    return a, max(0, a - int(round(0.010 * rate)))

def trim(clip, rate):
    """the clip from 10 ms before its attack, a 3 ms fade-in when something was cut (float copy)"""
    _, cut = attack(clip, rate)
    out = np.array(clip[cut:], dtype=float)
    if cut:
        k = min(len(out), int(round(0.003 * rate))); out[:k] *= np.linspace(0, 1, k, endpoint=False) if k else 1
    return out

if __name__ == '__main__':
    import soundfile as sf
    for d in sys.argv[1:]:
        x, rate = sf.read(d + '/plucks.wav'); x = x if x.ndim == 1 else x[:, 0]
        S = json.load(open(d + '/plucks.json'))['samples']; rows = []
        for s in S:
            a, cut = attack(x[s['offset']:s['offset'] + s['frames']], rate)
            rows.append((s['source'], s['pitch'], s['course'], 1000 * a / rate, 1000 * cut / rate))
        print(f'\n{d}: {len(rows)} plucks | attack ms after the file start | cut ms')
        for r in sorted(rows, key=lambda r: -r[3]): print(f'  {r[0]:<34} pitch {r[1]:<5} s{r[2]}  attack {r[3]:6.1f}  cut {r[4]:6.1f}')
        at = np.array([r[3] for r in rows]); print(f'  median attack {np.median(at):.1f} ms, over 30 ms: {(at > 30).sum()}, cut in total: {sum(r[4] > 0 for r in rows)} plucks')
