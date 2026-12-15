#!/usr/bin/env python3
"""The song's own beat, and where the video's closing ticks go (standard section 6, the count-in).

The owner, 2026-12-15: the ticks at the end were too fast and did not belong to the song. So the three ticks are one beat
apart, the first comes one beat after the last card starts, and the video ends one beat after the third: the replay's
first note lands exactly where a fourth tick would be.

usage: beat.py <notes.json> [fps=60] [ticks=3]   ->  "<beat_s> <duration_s> <tick1_s> <tick2_s> ..."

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
    fps = float(sys.argv[2]) if len(sys.argv) > 2 else 60
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 3
    beat, dur, at = plan(json.load(open(sys.argv[1])), fps, n)
    print(f'{beat:.3f} {dur:.6f} ' + ' '.join(f'{t:.4f}' for t in at))
