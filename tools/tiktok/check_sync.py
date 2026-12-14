"""TikTok lesson layer: measure the attacks in a sound file and compare them with notes.json.

usage: python-oud tools/tiktok/check_sync.py <notes.json> <sound.wav|.mp4> [--fps 30]

Attacks: spectral flux (log magnitude, 2048-sample window, 2.5 ms hop) with a moving-median threshold, peaks at least
60 ms apart. Each note is paired with the nearest attack within 80 ms. Prints every note's offset in ms and in frames,
and the notes with no attack near them. An offset is measured minus written (positive: the sound is late).
"""
import json, subprocess, sys
import numpy as np
from scipy.ndimage import median_filter

FFMPEG = '/opt/homebrew/bin/ffmpeg'


def load(path, sr=48000):
    raw = subprocess.run([FFMPEG, '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32), sr


def attacks(x, sr):
    hop, win = 120, 2048
    pad = np.concatenate([np.zeros(win), x, np.zeros(win)])
    n = (len(pad) - win) // hop
    w = np.hanning(win).astype(np.float32)
    frames = np.lib.stride_tricks.as_strided(pad, (n, win), (pad.strides[0] * hop, pad.strides[0]))
    mag = np.log1p(1000 * np.abs(np.fft.rfft(frames * w, axis=1)))
    flux = np.maximum(0, np.diff(mag, axis=0)).sum(axis=1)
    flux = np.concatenate([[0], flux])
    thr = median_filter(flux, size=int(0.4 * sr / hop)) * 1.6 + 0.08 * flux.max()
    out, last = [], -1e9
    for i in range(1, n - 1):
        if flux[i] > thr[i] and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1]:
            t = (i * hop + win / 2 - win) / sr   # the frame's centre, minus the front padding
            if t - last >= 0.06:
                out.append(t); last = t
    return np.array(out)


def main():
    notes_path, snd = sys.argv[1], sys.argv[2]
    fps = float(sys.argv[sys.argv.index('--fps') + 1]) if '--fps' in sys.argv else 30.0
    d = json.load(open(notes_path))
    lead = d.get('lead_in_s', 0)
    x, sr = load(snd)
    a = attacks(x, sr)
    offs, miss = [], []
    for n in d['notes']:
        t = n['t_on'] + lead
        if len(a) == 0:
            miss.append(n); continue
        j = int(np.argmin(np.abs(a - t)))
        if abs(a[j] - t) <= 0.08:
            offs.append((n, a[j] - t))
        else:
            miss.append(n)
    for n, o in offs:
        print(f"{n['i']:3d} {n['t_on']:7.3f} {n['name_ar']:>6} measured {n['t_on'] + o:7.3f}  {o * 1000:+6.1f} ms  {o * fps:+5.2f} frames")
    if offs:
        o = np.array([x for _, x in offs]) * 1000
        print(f"paired {len(offs)}/{len(d['notes'])}: median {np.median(o):+.1f} ms, max |offset| {np.abs(o).max():.1f} ms, "
              f"within one frame ({1000 / fps:.1f} ms): {(np.abs(o) <= 1000 / fps).sum()}/{len(o)}")
    for n in miss:
        print(f"no attack within 80 ms: note {n['i']} {n['name_ar']} at {n['t_on']:.3f}" + (' (heard-only)' if n.get('grace') else ''))
    print(f"attacks found: {len(a)}; first at {a[0]:.4f} s" if len(a) else 'no attacks found')


if __name__ == '__main__':
    main()
