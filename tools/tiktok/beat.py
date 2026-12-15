#!/usr/bin/env python3
"""The song's own beat, and where the video's closing ticks go (standard section 6, the count-in).

The owner, 2026-12-15: the ticks at the end were too fast and did not belong to the song. So the three ticks are one beat
apart, the first comes one beat after the last card starts, and the video ends one beat after the third: the replay's
first note lands exactly where a fourth tick would be.

usage: beat.py <notes.json> [fps=60] [ticks=3]   ->  "<beat_s> <duration_s> <tick1_s> <tick2_s> ..."
       beat.py <notes.json> --count-first        ->  shifts the notes three beats later IN THE FILE (the count comes
                                                     first); prints "<beat_s> <duration_s> <lead_s>"
       beat.py <notes.json> --follow             ->  the beats under the song, one per line

--follow: a player breathes (hob-eih: beats of 0.66-0.87 s), so a steady click drifts off the notes (15 % of them by more
than 50 ms). These beats follow him: each may be up to 15 % longer or shorter than the song's beat, and sits on a note
where one is near.

The beat: the length between 0.6 and 1.0 s (60-100 BPM) whose quarters fit the gaps between the notes best. It is a
measurement of these notes, not a claim about the written bar.
"""
import json
import math
import sys


def beat_of(onsets):
    gaps = [b - a for a, b in zip(onsets, onsets[1:]) if b - a > 0.05]
    if len(gaps) < 4:
        return 0.75
    best = (9.0, 0.75)
    for k in range(600, 1001, 5):
        q = k / 4000
        err = sum(abs(g / q - max(1, round(g / q))) for g in gaps) / len(gaps)
        best = min(best, (err, k / 1000))
    return best[1]


def follow(onsets, beat, step=0.01):
    n = int((onsets[-1] - onsets[0]) / step) + 2
    grid = [onsets[0] + i * step for i in range(n)]
    off = [min(0.2, min(abs(t - g) for t in onsets)) for g in grid]
    cost, prev = [1e9] * n, [-1] * n
    cost[0] = 0
    lo, hi = int(beat * 0.85 / step), int(beat * 1.15 / step) + 1
    for i in range(lo, n):
        for j in range(max(0, i - hi), i - lo + 1):
            c = cost[j] + off[i] + 0.6 * beat * ((grid[i] - grid[j]) / beat - 1) ** 2
            if c < cost[i]:
                cost[i], prev[i] = c, j
    i = min((k for k in range(n) if grid[k] > onsets[-1] - beat), key=lambda k: cost[k])
    out = []
    while i >= 0:
        near = min(onsets, key=lambda t: abs(t - grid[i]))
        out.append(near if abs(near - grid[i]) <= 0.04 else grid[i])     # exactly on the note when one is there
        i = prev[i]
    return out[::-1]


def plan(d, fps=60, ticks=3):
    notes = d['notes']
    beat = beat_of([n['t_on'] for n in notes])
    last = notes[-1]
    card = last.get('card')
    start = min(n['t_on'] for n in notes if n.get('card') == card) if card is not None else last['t_on']
    first = start + beat
    while first < last['t_off'] + 0.15:     # never a tick on top of the last note
        first += beat
    dur = math.ceil(round((first + ticks * beat) * fps, 6)) / fps
    return beat, dur, [dur - beat * (ticks - i) for i in range(ticks)]


if __name__ == '__main__':
    if '--follow' in sys.argv:
        d = json.load(open(sys.argv[1]))
        on = [n['t_on'] for n in d['notes']]
        print('\n'.join(f'{t:.4f}' for t in follow(on, beat_of(on))))
        sys.exit()
    if '--count-first' in sys.argv:
        d = json.load(open(sys.argv[1]))
        beat, dur, _ = plan(d, 60, 1)       # one closing tick; the replay's first tick is the beat after it: a count of four
        lead = round(3 * beat * 60) / 60
        for n in d['notes']:
            n['t_on'], n['t_off'] = round(n['t_on'] + lead, 4), round(n['t_off'] + lead, 4)
            n['frame_on'] = round(n['t_on'] * 60)
        d['end_s'], d['count_s'] = round(d['end_s'] + lead, 3), lead     # not lead_in_s: check_sync.py adds that one itself
        json.dump(d, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
        print(f'{beat:.3f} {math.ceil(round((dur + lead) * 60, 6)) / 60:.6f} {lead:.4f}')
        sys.exit()
    fps = float(sys.argv[2]) if len(sys.argv) > 2 else 60
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 3
    beat, dur, at = plan(json.load(open(sys.argv[1])), fps, n)
    print(f'{beat:.3f} {dur:.6f} ' + ' '.join(f'{t:.4f}' for t in at))
