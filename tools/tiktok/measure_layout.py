"""Measure a TikTok lesson frame: the visible bands top to bottom and the gaps between them, against TikTok's UI as
measured in its own upload preview (tiktok-video-standard.md sections 2 and 12).
usage: python-oud tools/tiktok/measure_layout.py <video.mp4> [seconds=3.4]
Prints each band (title, maqam line, big note, pill, neck, cards) with its y range, the gaps, and PASS/FAIL lines."""
import subprocess, sys
import numpy as np

video, at = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 3.4
X0, X1 = 190, 890  # the centre column: inside both button rails
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(at), '-i', video, '-frames:v', '1', '-vf',
                      f'crop={X1 - X0}:1920:{X0}:0,format=gray', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(1920, X1 - X0).astype(int)
lit = (a > 60).sum(1)
bands, start = [], None
for y, v in enumerate(lit):
    if v > 2 and start is None: start = y
    elif v <= 2 and start is not None:
        if y - start > 3: bands.append([start, y])
        start = None
merged = []  # join bands split by a thin dark row (a letter's dots, the pill's two halves)
for b in bands:
    if merged and b[0] - merged[-1][1] <= 8: merged[-1][1] = b[1]
    else: merged.append(b)
if len(merged) > 6: merged = merged[:5] + [[merged[5][0], merged[-1][1]]]  # the card row: its text lines are separate bands on the dark cards
names = ['title', 'maqam line', 'big note', 'pill', 'neck', 'cards']
if len(merged) == 6:  # the card row is the card boxes (dark walnut on ebony), not only their lit text
    rows = [y for y in range(merged[4][1] + 20, 1900) if (a[y] > 17).sum() > 150]
    if rows: merged[5] = [min(merged[5][0], rows[0]), max(merged[5][1], rows[-1] + 1)]
if len(merged) != len(names):
    print(f'found {len(merged)} bands, expected {len(names)}: {merged}'); sys.exit(1)
TABS, CAPTION2, CAPTION1 = 196, 1689, 1745  # TikTok's tab underline; a two-line / one-line caption's first line (preview, 2026-12-15)
print(f'{"band":12s} {"top":>5s} {"bottom":>6s}  gap above')
prev = TABS
for n, (t, b) in zip(names, merged):
    print(f'{n:12s} {t:5d} {b:6d}  {t - prev:5d}')
    prev = b
gap2, gap1 = CAPTION2 - prev, CAPTION1 - prev
print(f'{"caption":12s} {CAPTION2:5d}         {gap2:5d}  (two lines; {gap1} with one line)')
ok = True
for label, cond in [('top: title at least 120 px under the tabs', merged[0][0] - TABS >= 120),
                    ('maqam line -> big note at least 70 px', merged[2][0] - merged[1][1] >= 70),
                    ('cards end 50-110 px above a two-line caption', 50 <= gap2 <= 110)]:
    print(('PASS ' if cond else 'FAIL ') + label); ok &= cond
sys.exit(0 if ok else 2)
