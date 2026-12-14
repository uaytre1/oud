"""TikTok lesson layer: the H.264 previews, on the espresso background, with the app's oud sound at -14 LUFS.

usage: python3 tools/tiktok/finish.py <video-dir> [--sound app_sound.wav]

Writes layer_full_preview.mp4 (the lesson layer alone), text_hook_preview.mp4 and text_end_preview.mp4 (each text layer
alone), and v01_preview.mp4 (the finished preview: background + lesson layer + hook + end text + sound), all 1080x1920,
fps from notes.json, H.264 yuv420p (CRF 16, under 50 MB), AAC 48 kHz. The sound is levelled by two-pass loudnorm to
-14 LUFS integrated, true peak -1 dBTP, then measured again (ebur128) and printed.
"""
import json, os, re, subprocess, sys

FF = '/opt/homebrew/bin/ffmpeg'
BG = '0x120a05'


def run(args, **kw):
    return subprocess.run([FF, '-v', 'error', '-y', *args], check=True, **kw)


def loud_filter(wav):
    out = subprocess.run([FF, '-hide_banner', '-i', wav, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    m = json.loads(out[out.rindex('{'):out.rindex('}') + 1])
    return (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
            f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000")


def measure(path):
    err = subprocess.run([FF, '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    i = re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1]
    tp = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', err)[-1]
    return float(i), float(tp)


def main():
    d = sys.argv[1]
    snd = os.path.join(d, sys.argv[sys.argv.index('--sound') + 1] if '--sound' in sys.argv else 'app_sound.wav')
    meta = json.load(open(os.path.join(d, 'notes.json')))
    fps = meta['fps']
    lf = loud_filter(snd)
    enc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', str(fps), '-movflags', '+faststart',
           '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-shortest']
    bg = ['-f', 'lavfi', '-i', f'color=c={BG}:s=1080x1920:r={fps}']
    p = lambda f: os.path.join(d, f)
    for lay, out in [('layer_full.mov', 'layer_full_preview.mp4'), ('text_hook.mov', 'text_hook_preview.mp4'), ('text_end.mov', 'text_end_preview.mp4')]:
        run([*bg, '-i', p(lay), '-i', snd, '-filter_complex', f'[0][1]overlay=format=auto:shortest=1,format=yuv420p[v];[2:a]{lf}[a]',
             '-map', '[v]', '-map', '[a]', *enc, p(out)])
    run([*bg, '-i', p('layer_full.mov'), '-i', p('text_hook.mov'), '-i', p('text_end.mov'), '-i', snd, '-filter_complex',
         f'[0][1]overlay=format=auto:shortest=1[a1];[a1][2]overlay=format=auto[a2];[a2][3]overlay=format=auto,format=yuv420p[v];[4:a]{lf}[a]',
         '-map', '[v]', '-map', '[a]', *enc, p('v01_preview.mp4')])
    for f in ['layer_full_preview.mp4', 'text_hook_preview.mp4', 'text_end_preview.mp4', 'v01_preview.mp4']:
        i, tp = measure(p(f))
        n = subprocess.run(['/opt/homebrew/bin/ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries',
                            'stream=nb_read_frames', '-of', 'csv=p=0', p(f)], capture_output=True, text=True).stdout.strip()
        print(f'{f}: {os.path.getsize(p(f)) / 1e6:.1f} MB, {n} frames, {i:.1f} LUFS, true peak {tp:.1f} dBFS')


if __name__ == '__main__':
    main()
