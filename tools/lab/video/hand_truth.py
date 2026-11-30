"""Hand truth for false repeats (gate, 2026-11-30; thinker round 12, section 2.1). The picture is out of the product
but it is still truth for us: at a written note that repeats the name of the note before, a hand at rest is an exact
"no stroke" on a real player's own sound, room and phone.

usage: python tools/lab/video/hand_truth.py <video> <result.json> <out.json>   (lab tool; all data private)
  writes the labels {t, key, gap, label} for every written repeat in the first 60 s, and the video's numbers

Fixed rules (before any repeat was looked at), using hand.py's frames and block chooser:
1. Real strokes R = written notes with no 'g' flag whose key differs from the note before (first 60 s). They are
   alternated into two halves: the 12 moving blocks and the picture-sound shift are chosen on the first half
   (hand.choose), the second half checks the video.
2. Curve = the mean over the kept blocks of movement / that block's still mean (as hand.py).
3. Still moments = 10 ms grid times in the first 60 s more than 300 ms from every written note. Movement bar = the 95th
   percentile of the curve at the still moments (needs 20 still moments, else the video is "not usable").
4. Usable = the curve reaches the bar within one frame of 90% or more of the second-half real strokes.
5. A repeat = a written note with the same key as the note before, under 600 ms after it, in the first 60 s:
   CANNOT TELL when more than 8 written notes lie within 0.5 s either side (over 8 strokes a second) or the video is
   not usable; STROKE when the curve reaches the bar within one frame of the written time; STILL when it stays under
   the bar from 60 ms before to 60 ms after; otherwise CANNOT TELL.
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hand  # noqa: E402

LIMIT = 60.0


def main(video, resp, outp):
    r = json.load(open(resp))
    N = r['notes']
    T = np.array([r['start'] + n[0] for n in N])
    keys = [n[1] for n in N]
    sure = [not (len(n) > 3 and n[3] == 'g') for n in N]
    M, mt, fps, w, h = hand.frames(video)
    frame = 1 / fps if fps == fps and fps > 0 else 1 / 30
    R = np.array([T[i] for i in range(1, len(T)) if sure[i] and keys[i] != keys[i - 1] and T[i] < LIMIT])
    out = {'video': os.path.basename(video), 'fps': fps, 'real_strokes': int(len(R))}
    if len(R) < 8:
        out.update({'usable': False, 'why': 'fewer than 8 real strokes', 'labels': []})
        json.dump(out, open(outp, 'w'), indent=1)
        return out
    first, test = R[0::2], R[1::2]
    _, s, top, mu, _ = hand.choose(M, mt, first)
    curve = (M[:, top] / (mu + 1e-6)).mean(axis=1)
    ct = mt - s                                     # curve times in sound time

    def peak(a, b):
        k = (ct >= a) & (ct <= b)
        return float(curve[k].max()) if k.any() else float('nan')
    grid = np.arange(0.3, min(LIMIT, ct[-1]), 0.01)
    still = grid[np.min(np.abs(grid[:, None] - T[None, :]), axis=1) > 0.3]
    sv = np.array([np.interp(t, ct, curve) for t in still])
    out.update({'shift_ms': round(s * 1000), 'blocks': [[int(b % (w // 8)), int(b // (w // 8))] for b in top], 'still_moments': int(len(still))})
    if len(still) < 20:
        out.update({'usable': False, 'why': 'fewer than 20 still moments', 'labels': []})
        json.dump(out, open(outp, 'w'), indent=1)
        return out
    bar = float(np.percentile(sv, 95))
    hit = np.mean([peak(t - frame, t + frame) >= bar for t in test])
    usable = bool(hit >= 0.9)
    out.update({'bar': round(bar, 3), 'held_out_real_strokes_moving': round(float(hit), 3), 'usable': usable})
    labels = []
    for i in range(1, len(T)):
        t = T[i]
        if t >= LIMIT or keys[i] != keys[i - 1] or t - T[i - 1] >= 0.6:
            continue
        dense = int(((T > t - 0.5) & (T < t + 0.5)).sum()) - 1 > 8
        if not usable or dense:
            lab = 'CANNOT TELL'
        elif peak(t - frame, t + frame) >= bar:
            lab = 'STROKE'
        elif peak(t - 0.06, t + 0.06) < bar:
            lab = 'STILL'
        else:
            lab = 'CANNOT TELL'
        labels.append({'t': round(float(t), 3), 'key': keys[i], 'gap': round(float(t - T[i - 1]), 3), 'sure': sure[i], 'label': lab,
                       'move_at_pick': round(peak(t - frame, t + frame), 3)})
    out['labels'] = labels
    out['counts'] = {k: sum(1 for x in labels if x['label'] == k) for k in ('STROKE', 'STILL', 'CANNOT TELL')}
    json.dump(out, open(outp, 'w'), indent=1)
    return out


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    o = main(*sys.argv[1:])
    print(json.dumps({k: v for k, v in o.items() if k not in ('labels', 'blocks')}))
