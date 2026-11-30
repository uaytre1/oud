"""Does the picture know where the strokes are? (thinker round 6, idea 3, steps 1-4, and step 5 for usable videos.)

Owner, 2026-11-30: a reliable way to know which written notes are real strokes, "not guess". A string cannot be struck
without the right hand moving, and the picture shares no fault with any pitch or pick reader.

usage: python tools/lab/video/hand.py <video> <result.json> <out.json>
  <video>        the video (its sound must be the file the analyzer read, extracted from this same video)
  <result.json>  tools/lab/analyze_recording.mjs on that sound: notes [t from start, key, line, flag]; flag 'g' = unsure
  <out.json>     what was measured (private: Support/State/examples); a summary line goes to stdout
Needs ffmpeg on PATH and numpy. Nothing is written to disk but <out.json>; frames come through a pipe.

Fixed rules, the same for every video (chosen before any result was seen):
 1. Frames: grey, 160 pixels wide, the video's own frames and times (-fps_mode passthrough; each frame's time from
    ffmpeg's showinfo). Movement of block b at frame k = mean absolute change of its 8x8 pixels from frame k-1; it is
    placed at the middle of the two frames' times.
 2. Block score at a shift s: A = mean over the chosen sure picks p of the larger movement of the two movement frames
    nearest to p + s; B = movement frames 100 ms or more from every chosen sure pick + s (mean mu, deviation sd);
    score = (A - mu) / sd. KEEP = the 12 blocks with the highest score.
 3. Shift: s from -200 to +200 ms in 10 ms steps; the s with the highest mean score of its 12 kept blocks wins.
    (picture time = sound time + s.) Curve = mean over kept blocks of movement / mu of that block.
    A movement peak = a curve frame higher than both neighbours and at least the curve's median over the playing.
 4. Check: sure picks split by alternating (1st, 3rd, ... choose; 2nd, 4th, ... test). Blocks and shift are chosen on
    the first half only. Hit = a movement peak within 50 ms of the pick (after the shift). Placebo = times on a 10 ms
    grid inside the playing, 150 ms or more from every written note (sure or unsure), as many as the test half has
    sure picks, drawn with seed 0. Usable = hits >= 90% and placebo hits <= 15%. Also printed, as a measure only:
    the share of the playing's 10 ms grid within 50 ms of any movement peak (what a hit would be by chance).
 5. Usable videos only, with the blocks and shift of step 4 (the choice that was checked): each unsure note, peak within
    50 ms yes or no; and movement peaks at least as high as the median peak at a sure pick (peaks within 50 ms of a sure
    pick) with no written note within 60 ms.
"""
import json
import re
import subprocess
import sys
import threading

import numpy as np

WIDTH, BLOCK, KEEP = 160, 8, 12
SHIFTS = np.arange(-200, 201, 10) / 1000
NEAR_HIT, PLACEBO_GAP, MISS_GAP, OTHER_GAP = 0.05, 0.15, 0.06, 0.10


def frames(video):
    """Grey frames 160 wide through a pipe -> (per-block movement [frames-1, blocks], movement times, fps, w, h)."""
    probe = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-i', video, '-an', '-vf', f'scale={WIDTH}:-2,format=gray',
                            '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stderr.decode()
    m = re.search(r'Stream #\S+.*Video:.*?, (\d+)x(\d+).*?, ([\d.]+) fps', probe)
    fps = float(m.group(3)) if m else float('nan')
    sizes = re.findall(r'Stream #\S+.*Video: rawvideo.*?, (\d+)x(\d+)', probe)
    p = subprocess.Popen(['ffmpeg', '-v', 'info', '-hide_banner', '-nostdin', '-i', video, '-an', '-fps_mode', 'passthrough',
                          '-vf', f'scale={WIDTH}:-2,format=gray,showinfo', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'],
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    times = []

    def read_err():
        for line in p.stderr:
            t = re.search(rb'pts_time:\s*([-\d.e]+)', line)
            if t and b'Parsed_showinfo' in line:
                times.append(float(t.group(1)))
    th = threading.Thread(target=read_err)
    th.start()
    w, h = (int(sizes[-1][0]), int(sizes[-1][1])) if sizes else (None, None)
    if w is None:  # the scaled size: ask once more on a single frame
        raise RuntimeError('could not read the frame size')
    n = w * h
    by, bx = h // BLOCK, w // BLOCK
    prev, moves = None, []
    while True:
        buf = p.stdout.read(n)
        if len(buf) < n:
            break
        f = np.frombuffer(buf, np.uint8).reshape(h, w)[:by * BLOCK, :bx * BLOCK].astype(np.int16)
        if prev is not None:
            d = np.abs(f - prev).reshape(by, BLOCK, bx, BLOCK).mean(axis=(1, 3)).ravel()
            moves.append(d.astype(np.float32))
        prev = f
    p.wait()
    th.join()
    t = np.array(times[:len(moves) + 1])
    if len(t) != len(moves) + 1:
        raise RuntimeError(f'{len(t)} frame times for {len(moves) + 1} frames')
    return np.array(moves), (t[:-1] + t[1:]) / 2, fps, w, h


def peaks_of(c, lo):
    i = np.arange(1, len(c) - 1)
    keep = (c[i] > c[i - 1]) & (c[i] > c[i + 1]) & (c[i] >= lo)
    return i[keep]


def choose(M, mt, picks):
    """Blocks and shift from these sure picks (rules 2 and 3)."""
    best = None
    for s in SHIFTS:
        q = picks + s
        k = np.clip(np.searchsorted(mt, q), 1, len(mt) - 1)
        two = np.where(np.abs(mt[k - 1] - q) <= np.abs(mt[k] - q), k - 1, k)   # nearest
        other = np.where(np.abs(mt[k - 1] - q) <= np.abs(mt[k] - q), k, k - 1)  # the next nearest
        A = np.maximum(M[two], M[other]).mean(axis=0)
        far = np.ones(len(mt), bool)
        for x in q:
            far &= np.abs(mt - x) >= OTHER_GAP
        mu, sd = M[far].mean(axis=0), M[far].std(axis=0) + 1e-6
        score = (A - mu) / sd
        top = np.argsort(-score)[:KEEP]
        val = score[top].mean()
        if best is None or val > best[0]:
            best = (val, s, top, mu[top], score[top])
    return best


def main(video, result, out):
    r = json.load(open(result))
    notes = [(round(r['start'] + n[0], 3), n[1], len(n) > 3 and n[3] == 'g') for n in r['notes']]
    T = np.array([n[0] for n in notes])
    sure = np.array([n[0] for n in notes if not n[2]])
    unsure = np.array([n[0] for n in notes if n[2]])
    M, mt, fps, w, h = frames(video)
    res = {'video_fps': fps, 'frames': int(len(mt) + 1), 'size': [w, h], 'blocks': int(M.shape[1]),
           'keep': KEEP, 'sure': int(len(sure)), 'unsure': int(len(unsure))}
    if len(sure) < 8:
        res['usable'] = False
        res['why'] = 'fewer than 8 sure picks'
        json.dump(res, open(out, 'w'), indent=1)
        print(json.dumps(res))
        return
    first, test = sure[0::2], sure[1::2]
    val, s, top, mu, sc = choose(M, mt, first)
    curve = (M[:, top] / (mu + 1e-6)).mean(axis=1)
    play = (mt - s >= T[0]) & (mt - s <= T[-1] + 1)
    lo = float(np.median(curve[play]))
    pk = peaks_of(curve, lo)
    pt = mt[pk] - s                                   # peak times in sound time
    ph = curve[pk]

    def near(x, gap):
        if not len(pt):
            return False
        return bool(np.min(np.abs(pt - x)) <= gap)
    hits = [near(x, NEAR_HIT) for x in test]
    grid = np.arange(T[0], T[-1], 0.01)
    free = grid[np.min(np.abs(grid[:, None] - T[None, :]), axis=1) >= PLACEBO_GAP]
    # frames must exist there too
    free = free[(free + s >= mt[0]) & (free + s <= mt[-1])]
    rng = np.random.default_rng(0)
    plc = rng.choice(free, size=min(len(test), len(free)), replace=False) if len(free) else np.array([])
    phits = [near(x, NEAR_HIT) for x in plc]
    hit, plac = float(np.mean(hits)), (float(np.mean(phits)) if len(phits) else float('nan'))
    # chance level (a measure, not a rule): the share of the playing's 10 ms grid within 50 ms of any movement peak
    chance = float(np.mean([near(x, NEAR_HIT) for x in grid])) if len(grid) else float('nan')
    usable = bool(hit >= 0.9 and len(phits) and plac <= 0.15)
    bx = w // BLOCK
    res.update({'shift_ms': round(s * 1000), 'kept_blocks': [[int(b % bx), int(b // bx)] for b in top],
                'kept_scores': [round(float(v), 2) for v in sc], 'mean_score': round(float(val), 2),
                'peak_bar': round(lo, 3), 'peaks': int(len(pk)), 'test_sure': int(len(test)),
                'held_out_hits': int(sum(hits)), 'held_out_share': round(hit, 3),
                'placebo_n': int(len(plc)), 'placebo_free_times': int(len(free)), 'placebo_hits': int(sum(phits)),
                'placebo_share': round(plac, 3), 'time_near_a_peak': round(chance, 3), 'usable': usable})
    if usable:
        un = [(float(x), near(x, NEAR_HIT)) for x in unsure]
        at_sure = [ph[np.argmin(np.abs(pt - x))] for x in sure if near(x, NEAR_HIT)]
        bar = float(np.median(at_sure)) if at_sure else float('inf')
        inplay = (pt >= T[0] - 0.06) & (pt <= T[-1] + 0.06)
        lone = [float(t) for t, v in zip(pt[inplay], ph[inplay]) if v >= bar and np.min(np.abs(T - t)) > MISS_GAP]
        res.update({'unsure_with_peak': sum(1 for _, y in un if y), 'unsure_without_peak': sum(1 for _, y in un if not y),
                    'unsure_with_first10': [round(t, 3) for t, y in un if y][:10],
                    'unsure_without_first10': [round(t, 3) for t, y in un if not y][:10],
                    'strong_peak_bar': round(bar, 3), 'peaks_no_note': len(lone),
                    'peaks_no_note_first10': [round(t, 3) for t in lone[:10]]})
    json.dump(res, open(out, 'w'), indent=1)
    print(json.dumps({k: v for k, v in res.items() if 'first10' not in k and k not in ('kept_blocks', 'kept_scores')}))


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
