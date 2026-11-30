# Split a private pluck bank (plucks.wav + plucks.json, one file) into the site's bank: one 16-bit mono WAV per string
# (media/plucks/plucks-s1..s4.wav, each under 3 MB so a phone loads them one by one) and plucks.json with each pluck's
# offset inside its own string's file. The samples are copied as they are (no re-levelling, no re-encoding).
# usage: web_bank.py <bank dir> <out dir>      (2026-11-30: the strict bank, owner: "the stricter plucks sound better")
import sys, json, numpy as np, soundfile as sf
src, out = sys.argv[1:3]
x, rate = sf.read(src + '/plucks.wav', dtype='int16'); meta = json.load(open(src + '/plucks.json'))
files, samples = {}, []
for s in meta['samples']:
    f = 'plucks-s%d.wav' % s['course']; parts = files.setdefault(f, [])
    off = sum(len(p) for p in parts); parts.append(x[s['offset']:s['offset'] + s['frames']])
    samples.append({k: s[k] for k in ('source', 'pitch', 'course', 'stroke')} | {'file': f, 'offset': off, 'frames': s['frames']})
for f, parts in sorted(files.items()):
    sf.write(out + '/' + f, np.concatenate(parts), rate, subtype='PCM_16'); print(f, sum(len(p) for p in parts) / rate, 's')
json.dump({'rate': rate, 'samples': samples}, open(out + '/plucks.json', 'w'), separators=(',', ':'))
print(len(samples), 'plucks')
