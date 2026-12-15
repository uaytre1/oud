"""Adds the app's metronome click (js/audio.js click: 1200 Hz, gone in 50 ms) to a video's sound.

usage: python-oud add_clicks.py <sound.wav> <beats.txt> <lead_s> <soft 0|1>
lead_s > 0: three full ticks over the lead, before the song, and one a beat before the end: with the loop, a count of four. soft 1: a quiet tick on every beat of beats.txt (beat.py --follow).
"""
import sys

import numpy as np
import soundfile as sf

wav, beats, lead, soft = sys.argv[1], [float(x) for x in open(sys.argv[2])], float(sys.argv[3]), sys.argv[4] == '1'
x, sr = sf.read(wav)
t = np.arange(int(0.06 * sr)) / sr


def click(at, gain):
    i = round(at * sr)
    c = gain * np.sin(2 * np.pi * 1200 * t) * np.exp(-t / 0.012)
    n = min(len(c), len(x) - i)
    if n > 0:
        x[i:i + n] += c[:n] if x.ndim == 1 else c[:n, None]


if lead:
    for k in range(3):
        click(k * lead / 3, 0.45)
    click(len(x) / sr - lead / 3, 0.45)
if soft:
    for b in beats:
        click(b, 0.16)
sf.write(wav, x, sr, subtype='PCM_24')
