# Split a private pluck bank (plucks.wav + plucks.json, one file) into the site's bank: one 16-bit mono WAV per string
# (media/plucks/plucks-s1..s4.wav, each under 3 MB so a phone loads them one by one) and plucks.json with each pluck's
# offset inside its own string's file. The samples are copied as they are (no re-levelling, no re-encoding), only cut
# to start 10 ms before their attack (pluck_start.py, 2026-11-30: six of them sounded 34-66 ms late in Listen).
# usage: web_bank.py <bank dir> <out dir>      (2026-11-30: the strict bank, owner: "the stricter plucks sound better")
import sys, os, json, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pluck_start import trim
src, out = sys.argv[1:3]
x, rate = sf.read(src + '/plucks.wav', dtype='int16'); meta = json.load(open(src + '/plucks.json'))
files, samples = {}, []
for s in meta['samples']:
    f = 'plucks-s%d.wav' % s['course']; parts = files.setdefault(f, [])
    c = np.round(trim(x[s['offset']:s['offset'] + s['frames']], rate)).astype(np.int16)
    off = sum(len(p) for p in parts); parts.append(c)
    samples.append({k: s[k] for k in ('source', 'pitch', 'course', 'stroke')} | {'file': f, 'offset': off, 'frames': len(c)})
# PLUCKS_AAC (2026-12-11, a review: the WAVs were 8.3 MB of the install): each string file is then encoded to AAC 96 kb/s
# (.m4a, 1.7 MB in all); browsers decode it sample-aligned with the WAV (checked in Chromium: same length, lag 0,
# 35 dB SNR), so the offsets below stay right. The WAV is removed. After a rebuild: python3 tools/sw_media_revs.py
import subprocess
FF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'Support', 'Tools', 'ffmpeg')
for f, parts in sorted(files.items()):
    sf.write(out + '/' + f, np.concatenate(parts), rate, subtype='PCM_16'); print(f, sum(len(p) for p in parts) / rate, 's')
    m4a = f.replace('.wav', '.m4a')
    subprocess.run([FF, '-v', 'error', '-y', '-i', out + '/' + f, '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out + '/' + m4a], check=True)
    os.remove(out + '/' + f)
samples = [s | {'file': s['file'].replace('.wav', '.m4a')} for s in samples]
json.dump({'rate': rate, 'samples': samples}, open(out + '/plucks.json', 'w'), separators=(',', ':'))
print(len(samples), 'plucks')
