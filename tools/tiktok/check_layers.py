"""TikTok lesson layer: checks on the rendered layers, before hand-off (brief section 9).

usage: python-oud tools/tiktok/check_layers.py <video-dir>

1. Format: every .mov is ProRes 4444 with alpha, 1080x1920, fps from notes.json, the same frame count; app_sound.wav lasts
   exactly frames / fps.
2. Safe zones: in every frame of every layer, nothing visible (alpha) in the top 12 % (y 0-230), the bottom 18 %
   (y 1574-1920) or the right 14 % (x 929-1080). Also proves the background is transparent there.
3. Onsets (layer_full): at each note's frame_on the finger dot is brass at its place (an open note: the ring at the nut),
   and the plucked string is the bright one.
Prints PASS or FAIL per check.
"""
import json, os, subprocess, sys
import numpy as np

FF, FP = '/opt/homebrew/bin/ffmpeg', '/opt/homebrew/bin/ffprobe'
W, H = 1080, 1920
ZONES = {'top': (slice(0, 230), slice(0, W)), 'bottom': (slice(1574, H), slice(0, W)), 'right': (slice(230, 1574), slice(929, W))}
# the neck as layer.html draws it: svg at (60, 800), 840 x 362 for a 340 x 146 viewBox (uniform scale, centred)
SC = 840 / 340
OY = 800 + (362 - 146 * SC) / 2
OPEN = [60, 55, 50, 45, 43, 41]
nx = lambda midi, s: 50 + 1100 * (1 - 2 ** (-(midi - OPEN[s - 1]) / 12))
ny = lambda s: 18 + (6 - s) * 22
px = lambda x, y: (int(round(60 + x * SC)), int(round(OY + y * SC)))


def probe(path):
    out = subprocess.run([FP, '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries',
                          'stream=codec_name,profile,pix_fmt,width,height,r_frame_rate,nb_read_frames', '-of', 'json', path],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)['streams'][0]


def frames(path):
    p = subprocess.Popen([FF, '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], stdout=subprocess.PIPE)
    n = W * H * 4
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 4)
    p.wait()


def main():
    d = sys.argv[1]
    meta = json.load(open(os.path.join(d, 'notes.json')))
    fps, notes = meta['fps'], meta['notes']
    layers = [f for f in ['layer_full.mov', 'text_hook.mov', 'text_end.mov'] if os.path.exists(os.path.join(d, f))]
    ok_all = True
    counts = {}
    for f in layers:
        s = probe(os.path.join(d, f))
        num, den = map(int, s['r_frame_rate'].split('/'))
        counts[f] = int(s['nb_read_frames'])
        good = s['codec_name'] == 'prores' and s['pix_fmt'].startswith('yuva444') and (s['width'], s['height']) == (W, H) and num / den == fps
        print(f"{'PASS' if good else 'FAIL'} format {f}: {s['codec_name']} {s.get('profile')} {s['pix_fmt']} {s['width']}x{s['height']} {num}/{den} fps, {counts[f]} frames")
        ok_all &= good
    same = len(set(counts.values())) == 1
    n = next(iter(counts.values()))
    wav = os.path.join(d, 'app_sound.wav')
    dur = float(subprocess.run([FP, '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav], capture_output=True, text=True).stdout)
    good = same and abs(dur - n / fps) < 1e-3
    print(f"{'PASS' if good else 'FAIL'} length: frames {counts}, = {n / fps:.3f} s; app_sound.wav {dur:.3f} s")
    ok_all &= good

    onset = {}
    for nt in notes:
        onset.setdefault(nt['frame_on'], nt)
    for f in layers:
        worst = {z: 0 for z in ZONES}
        bad_onsets = []
        for k, fr in enumerate(frames(os.path.join(d, f))):
            a = fr[:, :, 3]
            for z, (ys, xs) in ZONES.items():
                worst[z] = max(worst[z], int(a[ys, xs].max()))
            if f == 'layer_full.mov' and k in onset:
                nt = onset[k]
                y = ny(nt['string'])
                if nt['finger']:
                    cx, cy = px(nx(nt['midi'], nt['string']), y)
                    probe_pts = [(cx - 22, cy), (cx + 22, cy), (cx, cy - 22)]
                else:
                    cx, cy = px(74, y)
                    probe_pts = [(cx + int(11 * SC), cy), (cx - int(11 * SC), cy), (cx, cy - int(11 * SC))]
                brass = [fr[yy, xx, :3] for xx, yy in probe_pts]
                is_brass = sum(int(c[0]) > 200 and 140 < int(c[1]) < 205 and int(c[2]) < 140 for c in brass) >= 2
                # the plucked string: brightest of the six at points clear of the dot, the ring, the marks and the arrow
                xs_clear = [x for x in (100, 130, 160, 190, 250, 280) if abs(x - (nx(nt['midi'], nt['string']) if nt['finger'] else 74)) > 24
                            and all(abs(x - nx(o['midi'], nt['string'])) > 8 for o in notes if o['string'] == nt['string'] and o['finger'])]
                lum = []
                for s in range(1, 7):
                    v = [fr[px(x, ny(s))[1], px(x, ny(s))[0], :3].astype(int).sum() for x in xs_clear]
                    lum.append(np.median(v) if v else 0)
                right_string = int(np.argmax(lum)) + 1 == nt['string']
                if not (is_brass and right_string):
                    bad_onsets.append((nt['i'], k, nt['name_ar'], 'dot' if not is_brass else '', 'string' if not right_string else '', [tuple(int(v) for v in c) for c in brass]))
        good = all(v == 0 for v in worst.values())
        print(f"{'PASS' if good else 'FAIL'} safe zones {f}: max alpha top {worst['top']}, bottom {worst['bottom']}, right {worst['right']} (0 = empty)")
        ok_all &= good
        if f == 'layer_full.mov':
            good = not bad_onsets
            print(f"{'PASS' if good else 'FAIL'} onsets: {len(onset) - len(bad_onsets)}/{len(onset)} onset frames show the dot (or open ring) in place and the right string lit")
            for b in bad_onsets:
                print('   ', b)
            ok_all &= good
    print('ALL PASS' if ok_all else 'SOME FAIL')


if __name__ == '__main__':
    main()
