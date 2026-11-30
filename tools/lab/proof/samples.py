"""Before / after samples for the owner's ear (lead thinker's working order, section 13, 2026-11-30). The owner gave four
videos "for tests" and wants to hear each change, with no question asked of him. All audio is private, never in git.

usage (repo root, Support/Tools/python-oud):
  python tools/lab/proof/samples.py before                     today's live analyzer (the pinned app copy below)
  python tools/lab/proof/samples.py after --analyzer <dir|commit>   a changed analyzer: a folder holding
         tools/lab/analyze_recording.mjs, js/upload-analyze.js, js/notes.js, media/crepe-tiny.bin (a private copy), or a
         commit of this repo (exported to Support/State/proof/samples/analyzer-<commit>)
  python tools/lab/proof/samples.py check                      the checks (runs "before" again into check-run/ and compares)
Out: Support/State/review/2026-11-30-four-videos/ : <name>-original.mp3, <name>-before.mp3, <name>-after.mp3,
readings/<name>-<before|after>.json, analyzers.txt, checks.md. Names: video12, video28, video31, video33 (the owner's four
test videos, numbered as in his "Oud videos" folder) and upload1 (example 37).

Fixed (the same for before and after; only the reading changes):
- Reading: the analyzer's tools/lab/analyze_recording.mjs on the whole sound, each as its own machine-lock turn.
- Sound: what the app's Listen plays for an upload today: the app's own js/plucks.js renderPlucks (ring 2, pairs, one
  strength, no tuning offset), run in a browser on the song the app saves (js/my-songs.js makeSong, every written note),
  from a clean copy of the live commit RENDER_COMMIT, pinned so that "after" uses the same renderer.
- 20 s: from 0.3 s before the first written note (or the start of the file if that is sooner) in both the original and
  the notes alone; the notes alone have no original under them. The render is placed so its first attack (the first
  2 ms frame at half the peak of its first 0.4 s, as tools/lab/oud/pluck_start.py) sits on the first written pick.
- Loudness: each clip scaled to an RMS of -20 dBFS; a clip whose peak would pass 0.98 is scaled down instead and marked.
  MP3: ffmpeg libmp3lame -q:a 2.
"""
import hashlib
import json
import os
import shutil
import socket
import subprocess
import sys
import time

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
ST = os.path.join(REPO, '..', 'Support', 'State')
TOOLS = os.path.join(REPO, '..', 'Support', 'Tools')
LOCK = os.path.join(REPO, 'tools', 'lab', 'machine_lock.sh')
RENDER_COMMIT = '07e4b2b'          # origin/main = the live site on 2026-11-30 (build 2026-11-30.12, analyzer df83bc98af)
APP = os.path.join(ST, 'proof', 'samples', 'app-' + RENDER_COMMIT)
OUT = os.path.join(ST, 'review', '2026-11-30-four-videos')
EX = os.path.join(ST, 'examples', 'audio')
RECS = [('video12', os.path.join(EX, '12.wav')), ('video28', os.path.join(EX, '28.wav')), ('video31', os.path.join(EX, '31.wav')),
        ('video33', os.path.join(EX, '33.wav')), ('upload1', os.path.join(EX, '37.wav'))]
SR = 44100
LEAD, LEN, RMS = 0.3, 20.0, -20.0


def env():
    e = dict(os.environ)
    e['PATH'] = os.path.join(TOOLS, 'pw', 'node', 'bin') + os.pathsep + TOOLS + os.pathsep + e['PATH']
    e['NODE_PATH'] = os.path.join(TOOLS, 'pw', 'node_modules')
    return e


def export(commit, d):
    if not os.path.exists(os.path.join(d, 'js', 'upload-analyze.js')):
        os.makedirs(d, exist_ok=True)
        a = subprocess.run(['git', 'archive', commit], cwd=REPO, capture_output=True, check=True).stdout
        subprocess.run(['tar', '-x', '-C', d], input=a, check=True)
    return d


def analyzer_hash(d):
    return hashlib.sha1(open(os.path.join(d, 'js', 'upload-analyze.js'), 'rb').read() + open(os.path.join(d, 'js', 'notes.js'), 'rb').read()).hexdigest()[:10]


def read(an, wav, out):
    with open(out + '.part', 'w') as fo:
        p = subprocess.run([LOCK, 'heavy', 'nice', '-n', '15', 'node', 'tools/lab/analyze_recording.mjs', wav], cwd=an, env=env(), stdout=fo, stderr=subprocess.DEVNULL)
    if p.returncode:
        raise RuntimeError(f'analyzer failed on {wav}')
    os.replace(out + '.part', out)
    time.sleep(7)


TONIC = {'do': 'Do', 'doS': 'Do♯', 're': 'Re', 'miB': 'Mi♭', 'mi': 'Mi', 'fa': 'Fa', 'faS': 'Fa♯', 'sol': 'Sol', 'laB': 'La♭', 'la': 'La', 'si': 'Si♭', 'siN': 'Si'}


def make_song(r, sid, duration):
    """as js/my-songs.js makeSong"""
    main = sum(1 for n in r['notes'] if not (len(n) > 3 and n[3] == 'g'))
    return {'id': sid, 'title': sid, 'titleEn': 'My song', 'artist': '', 'part': 'Whole recording', 'mine': True,
            'maqam': f"{r['maqamFamily']} on {TONIC.get(r['tonic'], r['tonic'])}", 'made': '2026-11-30',
            'versions': [{'id': 'upload', 'name': 'My oud notes', 'about': '', 'media': {'file': sid, 'duration': round(duration, 3), 'starts': {'p1': r['start']}},
                          'source': '', 'passes': [{'id': 'p1', 'title': 'Whole recording', 'end': round(r['end'], 3), 'notes': r['notes'],
                                                    'unlabelledPicks': r.get('unlabelledPicks')}]}]}


def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


def render(r, name, duration, work):
    sj = os.path.join(work, name + '.song.json')
    json.dump(make_song(r, 'sample-' + name, duration), open(sj, 'w'))
    port = free_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1.5)
        f32 = os.path.join(work, name + '.f32')
        p = subprocess.run([LOCK, 'heavy', 'nice', '-n', '15', 'node', os.path.join(HERE, 'samples_render.cjs'), str(port), sj, f32], env=env(), cwd=REPO)
        if p.returncode:
            raise RuntimeError(f'render failed for {name}')
    finally:
        srv.terminate()
    time.sleep(7)
    x = np.fromfile(f32, dtype=np.float32).astype(np.float64)
    sr = json.load(open(f32 + '.json'))['sr']
    if sr != SR:
        import librosa
        x = librosa.resample(x, orig_sr=sr, target_sr=SR)
    return x


def attack(x):
    f = int(0.002 * SR); n = min(len(x), int(0.4 * SR)) // f
    lv = np.abs(x[:n * f]).reshape(n, f).max(axis=1)
    return int(np.argmax(lv >= 0.5 * lv.max())) * f


def level(x):
    rms = 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    g = 10 ** ((RMS - rms) / 20)
    pk = np.abs(x).max() * g
    marked = pk > 0.98
    if marked:
        g *= 0.98 / pk
    return x * g, marked


def mp3(x, path, work):
    w = os.path.join(work, os.path.basename(path)[:-4] + '.wav')
    sf.write(w, x, SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-codec:a', 'libmp3lame', '-q:a', '2', path], check=True, env=env())


def clip_window(r):
    s0 = max(0.0, r['start'] - LEAD)
    return s0, s0 + LEN


def notes_clip(r, x):
    s0, _ = clip_window(r)
    a = attack(x)
    want = int(round((r['start'] - s0) * SR))
    out = np.zeros(int(LEN * SR))
    src = x[max(0, a - want):]
    pad = max(0, want - a)
    out[pad:pad + len(src[:len(out) - pad])] = src[:len(out) - pad]
    return out


def run(label, an, out=OUT):
    os.makedirs(os.path.join(out, 'readings'), exist_ok=True)
    work = os.path.join(out, 'work'); os.makedirs(work, exist_ok=True)
    meta = {}
    for name, wav in RECS:
        y, _ = sf.read(wav)
        y = y if y.ndim == 1 else y.mean(axis=1)
        rp = os.path.join(out, 'readings', f'{name}-{label}.json')
        read(an, os.path.abspath(wav), rp)
        r = json.load(open(rp))
        s0, s1 = clip_window(r)
        if label == 'before':
            o, mo = level(y[int(s0 * SR):int(s1 * SR)])
            mp3(o, os.path.join(out, f'{name}-original.mp3'), work)
        x = render(r, f'{name}-{label}', len(y) / SR, work)
        c, mc = level(notes_clip(r, x))
        mp3(c, os.path.join(out, f'{name}-{label}.mp3'), work)
        meta[name] = {'start': r['start'], 'clip': [round(s0, 3), round(s1, 3)], 'notes_in_clip': sum(1 for n in r['notes'] if n[0] + r['start'] < s1),
                      'scaled_down': bool(mc), 'maqam': r['maqam'], 'offset': r['offset']}
        print(name, label, json.dumps(meta[name]), flush=True)
    with open(os.path.join(out, 'analyzers.txt'), 'a') as f:
        f.write(f"{label}: analyzer {analyzer_hash(an)} ({an}); renderer: js/plucks.js of {RENDER_COMMIT}\n")
    json.dump(meta, open(os.path.join(out, f'meta-{label}.json'), 'w'), indent=1)
    return meta


def decoded(path):
    y = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-'], capture_output=True, env=env(), check=True).stdout
    return np.frombuffer(y, dtype=np.float32)


def check():
    lines = ['# Checks of the before/after samples (2026-11-30)', '']
    cr = os.path.join(OUT, 'check-run')
    if os.path.exists(cr):
        shutil.rmtree(cr)
    run('before', APP, cr)
    same_files = all(open(os.path.join(OUT, f'{n}-before.mp3'), 'rb').read() == open(os.path.join(cr, f'{n}-before.mp3'), 'rb').read() for n, _ in RECS)
    same_read = all(json.load(open(os.path.join(OUT, 'readings', f'{n}-before.json')))['notes'] == json.load(open(os.path.join(cr, 'readings', f'{n}-before.json')))['notes'] for n, _ in RECS)
    lines.append(f"1. The tool run twice on the same analyzer gives the same files: {'yes' if same_files and same_read else 'NO'} (MP3 bytes the same: {same_files}; readings the same: {same_read}).")
    lib = os.path.join(ST, 'proof', 'library', analyzer_hash(APP))
    stored = {'video28': 'up-v14044g50000d3egcinog65i', 'video31': 'ex31', 'video33': 'ex33', 'upload1': 'ex37'}
    res = []
    for n, k in stored.items():
        f = os.path.join(lib, k + '.json')
        if os.path.exists(f):
            res.append((n, json.load(open(f))['notes'] == json.load(open(os.path.join(OUT, 'readings', f'{n}-before.json')))['notes']))
    lines.append(f"2. The live analyzer reproduces the stored reading note for note (library run of the same analyzer, an independent run): "
                 f"{'yes' if res and all(v for _, v in res) else 'NO'} ({', '.join(f'{n}: {v}' for n, v in res)}; video12 has no earlier reading).")
    al = []
    for n, _ in RECS:
        r = json.load(open(os.path.join(OUT, 'readings', f'{n}-before.json')))
        s0, _ = clip_window(r)
        z = decoded(os.path.join(OUT, f'{n}-before.mp3'))
        f = int(0.002 * SR); m = len(z) // f
        lv = np.abs(z[:m * f]).reshape(m, f).max(axis=1)
        first = int(np.argmax(lv >= 0.5 * lv[:int(0.4 * SR / f) + int((r['start'] - s0) * SR / f)].max())) * f / SR
        al.append((n, round(1000 * (first - (r['start'] - s0)), 1)))
    lines.append(f"3. Original and notes alone cover the same 20 s, first note within 20 ms of its place (the notes-alone clip's first attack against "
                 f"the first written pick, after MP3): {'yes' if all(abs(v) <= 20 for _, v in al) else 'NO'} ({', '.join(f'{n} {v:+.0f} ms' for n, v in al)}).")
    if all(os.path.exists(os.path.join(OUT, f'{n}-after.mp3')) for n, _ in RECS):
        lv = [(n, 20 * np.log10(np.sqrt(np.mean(decoded(os.path.join(OUT, f'{n}-before.mp3')) ** 2)) / np.sqrt(np.mean(decoded(os.path.join(OUT, f'{n}-after.mp3')) ** 2)))) for n, _ in RECS]
        lines.append(f"4. Before and after: one renderer and setting; loudness within 1 dB: {'yes' if all(abs(v) <= 1 for _, v in lv) else 'NO'} ({', '.join(f'{n} {v:+.2f} dB' for n, v in lv)}).")
    else:
        pk = [(n, float(np.abs(decoded(os.path.join(OUT, f'{n}-before.mp3'))).max())) for n, _ in RECS]
        lines.append(f"4. No \"after\" yet. Before: one renderer and setting by construction (js/plucks.js of {RENDER_COMMIT}), peaks "
                     + ', '.join(f'{n} {v:.2f}' for n, v in pk) + f"; clipping: {'none' if all(v < 1.0 for _, v in pk) else 'YES'}.")
    st = subprocess.run(['git', 'status', '--short'], cwd=REPO, capture_output=True, text=True).stdout
    media = [l for l in st.splitlines() if l.lower().endswith(('.mp3', '.wav', '.m4a', '.mp4', '.mov', '.f32'))]
    lines.append(f"5. Nothing in git (git status shows no media): {'yes' if not media else 'NO: ' + ', '.join(media)}.")
    open(os.path.join(OUT, 'checks.md'), 'w').write('\n'.join(lines) + '\n')
    print('\n'.join(lines))


def main(argv):
    if len(argv) < 2:
        sys.exit(__doc__)
    export(RENDER_COMMIT, APP)
    if argv[1] == 'before':
        run('before', APP)
    elif argv[1] == 'after':
        if '--analyzer' not in argv:
            sys.exit(__doc__)
        a = argv[argv.index('--analyzer') + 1]
        an = a if os.path.isdir(a) else export(a, os.path.join(ST, 'proof', 'samples', 'analyzer-' + a))
        run('after', os.path.abspath(an))
    elif argv[1] == 'check':
        check()
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv)
