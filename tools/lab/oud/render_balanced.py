"""Render measured song notes with the private balanced bank and the same-course ringing rule."""
import argparse
import json
from collections import defaultdict
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
from scipy import signal


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ['bank', 'score', 'output']:
        parser.add_argument(name, type=Path)
    parser.add_argument('--low-fa', type=Path)
    parser.add_argument('--melody-only', action='store_true')
    args = parser.parse_args()
    chart = json.loads(args.score.read_text())
    notes = [n for n in chart['notes'] if not args.melody_only or not n['grace']]
    bank, rate = sf.read(args.bank / 'plucks.wav')
    audit = json.loads((args.bank / 'plucks.json').read_text())
    pools = defaultdict(list)
    for row in audit['samples']:
        pools[row['pitch'], row['course'], row['stroke']].append(bank[row['offset']:row['offset'] + row['frames']])

    fallback = None
    if args.low_fa:
        raw, source_rate = sf.read(args.low_fa)
        # The app's offline reference starts its first pluck at 0.1 s.
        raw = librosa.resample(raw[round(.1 * source_rate):], orig_sr=source_rate, target_sr=rate)
        weight = signal.butter(1, 180, 'highpass', fs=rate, output='sos')
        initial = signal.sosfilt(weight, raw)[:round(.5 * rate)]
        fallback = raw * min(audit['samples'][0]['weighted_rms'] / np.sqrt(np.mean(initial ** 2)),
                             .8 / np.max(abs(raw)))

    starts = [round((1 + n['t']) * rate) for n in notes]
    next_start, chokes = {}, [None] * len(notes)
    for i in reversed(range(len(notes))):
        course = notes[i]['string']
        chokes[i] = next_start.get(course)
        next_start[course] = starts[i]

    mix = np.zeros(starts[-1] + round(5 * rate))
    counts = defaultdict(int)
    adaptation = defaultdict(int)
    prev, stroke = -10, 'up'
    tail = 0
    for n, start, choke in zip(notes, starts, chokes):
        midi, course = n['midi'], n['string']
        stroke = 'up' if n['t'] - prev < .18 and stroke == 'down' else 'down'
        prev = n['t']
        pitch = 57 if (midi, course) == (56.5, 2) else midi
        key = next(((pitch, course, choice) for choice in (stroke, 'down', 'up')
                    if (pitch, course, choice) in pools), None)
        if key:
            pool = pools[key]
            clip = pool[counts[key] % len(pool)]
            counts[key] += 1
            if pitch != midi:
                adaptation['half-flat from same-course La'] += 1
                clip = librosa.resample(clip, orig_sr=rate, target_sr=rate * 2 ** ((pitch - midi) / 12))
        elif midi == 41 and fallback is not None:
            adaptation['computer low Fa'] += 1
            clip = fallback
        else:
            raise SystemExit(f'No clean sample for MIDI {midi} on course {course} at {n["t"]:.3f}s')

        if choke is not None and len(clip) > choke - start:
            edge = choke - start
            stop = min(len(clip), edge + round(.015 * rate))
            clip = clip[:stop].copy()
            clip[edge:] *= np.linspace(1, 0, stop - edge)
        finish = start + len(clip)
        mix[start:finish] += clip
        tail = max(tail, finish)
    mix = mix[:tail + round(.10 * rate)]
    mix *= min(1, .88 / max(abs(mix)))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    sf.write(args.output, mix, rate, subtype='PCM_16')
    print(f'{chart["song"]}: {len(notes)} notes, {len(mix) / rate:.2f} s, peak {max(abs(mix)):.3f}; {dict(adaptation)}')


if __name__ == '__main__':
    main()
