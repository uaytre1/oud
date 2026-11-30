"""The small ear question (lead thinker's 2c, 2026-12-01): does the hearing agent hear strokes between the beats on one note?
Four passages of upload 1 and ten catch clips with exact truth, mixed blind, at 60% speed. Its answer on upload 1 counts
as evidence only if it is right on 9 of the 10 catch clips (mark fixed before).

usage: python tools/lab/proof/ear_clips.py make <out dir for the agent> <private key dir>
       python tools/lab/proof/ear_clips.py score <private key dir> <answers.md>
The clips go ONLY into the hearing agent's mailbox (Messages/For Antigravity, gate's ruling); never git, nothing else.

Fixed (before any answer):
- Real passages, upload 1 (example 37), in the reading's time (from its first note, +1.167 s in the file): 0.0-0.9 s (the
  app wrote no between-beat repeat: the same note four times about 230 ms apart), 2.1-2.8, 5.4-5.9, 13.0-14.2 s; each cut
  with 0.1 s either side.
- Catch clips, 10, rendered by tools/lab/oud/render_import2.py (ring 2 and pairs, --dyn) from his plucks at upload 1's
  tuning (-1.12) on its own notes (re high, la, fa, mi half-flat, re high): 3 to 5 strokes ON the beat 230 ms apart in
  every clip; the five "with" clips add a stroke of the same note between two beats (at half the beat, +-10 ms, seed 1)
  in some or all gaps, 2 or 6 dB under the beat (2b's median and 90th percentile of real alternation); the five "none"
  clips have only the beats, ringing. Every catch clip gets the course's beating: a copy 3 cents sharp at -6 dB.
- All 14 clips: 60% speed with the pitch kept (ffmpeg atempo=0.6), the same loudness (RMS -20 dBFS), MP3, shuffled with
  seed 20261201 into clip01..clip14. The key stays in <private key dir>/key.json.
- The one question per clip: are there strokes between the beats on one note, yes or no. Nothing about the app's reading
  or about which clips are made is said.
"""
import json
import os
import re
import subprocess
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import twin as TW  # noqa: E402

SR = 44100
U1 = os.path.join(TW.ST, 'examples', 'audio', '37.wav')
START, OFF = 1.167, -1.12
PASSAGES = [(0.0, 0.9), (2.1, 2.8), (5.4, 5.9), (13.0, 14.2)]
BEAT = 0.23
CATCH = [  # (key, beats, with?, gaps with a between-beat stroke, dB under)
    ('reH', 4, True, 'all', 2), ('la', 5, True, 'some', 6), ('fa', 3, True, 'all', 6), ('mi', 4, True, 'some', 2), ('reH', 5, True, 'all', 2),
    ('reH', 4, False, None, 0), ('la', 5, False, None, 0), ('fa', 3, False, None, 0), ('mi', 4, False, None, 0), ('la', 4, False, None, 0)]


def env():
    e = dict(os.environ)
    e['PATH'] = os.path.join(TW.REPO, '..', 'Support', 'Tools') + os.pathsep + e['PATH']
    return e


def keys():
    src = open(os.path.join(REPO, 'js', 'notes.js')).read()
    return {m.group(1): (float(m.group(2)), int(m.group(3))) for m in re.finditer(r"(\w+)\s*:\s*\{[^}]*?midi\s*:\s*([\d.]+)[^}]*?string\s*:\s*(\d+)", src)}


def level(x):
    rms = np.sqrt(np.mean(x ** 2)) + 1e-12
    g = 10 ** (-20 / 20) / rms
    return x * min(g, 0.98 / (np.abs(x).max() + 1e-12))


def to_mp3(x, path, work):
    w = os.path.join(work, os.path.basename(path)[:-4] + '.full.wav')
    sf.write(w, level(x), SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', 'atempo=0.6', '-codec:a', 'libmp3lame', '-q:a', '2', path], check=True, env=env())


def make(outdir, keydir):
    outdir, keydir = os.path.abspath(outdir), os.path.abspath(keydir)
    os.makedirs(outdir, exist_ok=True); os.makedirs(keydir, exist_ok=True)
    work = os.path.join(keydir, 'work'); os.makedirs(work, exist_ok=True)
    K = keys()
    y = TW.load(U1)
    clips = []
    for lo, hi in PASSAGES:
        a, b = START + lo - 0.1, START + hi + 0.1
        clips.append({'kind': 'real', 'what': f'upload 1, {lo}-{hi} s from its first note', 'x': y[int(a * SR):int(b * SR)]})
    rng = np.random.default_rng(1)
    for i, (key, beats, withs, gaps, under) in enumerate(CATCH):
        m, string = K[key]
        notes, truth = [], []
        t0 = 0.3
        for b in range(beats):
            notes.append({'t': round(t0 + b * BEAT, 4), 'midi': round(m + OFF, 3), 'string': string, 'level': 0.0})
            truth.append({'t': round(t0 + b * BEAT + 0.01, 4), 'between': False})
        if withs:
            use = range(beats - 1) if gaps == 'all' else [g for g in range(beats - 1) if g % 2 == 0]
            for g in use:
                tb = t0 + g * BEAT + BEAT / 2 + float(rng.uniform(-0.01, 0.01))
                notes.append({'t': round(tb, 4), 'midi': round(m + OFF, 3), 'string': string, 'level': -float(under)})
                truth.append({'t': round(tb + 0.01, 4), 'between': True})
        notes.sort(key=lambda n: n['t'])
        nj = os.path.join(work, f'catch{i}.notes.json')
        json.dump({'notes': notes}, open(nj, 'w'))
        raw = os.path.join(work, f'catch{i}.wav')
        subprocess.run([sys.executable, os.path.join(REPO, 'tools', 'lab', 'oud', 'render_import2.py'), TW.BANK, nj, TW.LOWFA, raw, '--dyn'],
                       check=True, cwd=os.path.join(REPO, 'tools', 'lab', 'oud'), stdout=subprocess.DEVNULL)
        x = TW.load(raw)
        n_end = int((t0 + (beats - 1) * BEAT + 0.4) * SR)
        x = x[:n_end]
        import librosa
        sharp = librosa.resample(x, orig_sr=SR, target_sr=SR / 2 ** (3 / 1200))[:len(x)]
        x = x + 10 ** (-6 / 20) * np.pad(sharp, (0, len(x) - len(sharp)))
        clips.append({'kind': 'catch', 'what': f"{key}, {beats} beats 230 ms apart" + (f", between-beat strokes in {gaps} gaps, {under} dB under" if withs else ', no stroke between'),
                      'between': withs, 'truth': truth, 'x': x})
    order = np.random.default_rng(20261201).permutation(len(clips))
    key = []
    for k, ci in enumerate(order):
        c = clips[ci]
        name = f'clip{k + 1:02d}.mp3'
        to_mp3(c['x'], os.path.join(outdir, name), work)
        key.append({'clip': name, 'kind': c['kind'], 'what': c['what'], 'between': c.get('between'), 'truth': c.get('truth')})
    json.dump(key, open(os.path.join(keydir, 'key.json'), 'w'), indent=1)
    print(f'{len(key)} clips written to {outdir}; key in {keydir}/key.json')


def score(keydir, answers):
    key = json.load(open(os.path.join(keydir, 'key.json')))
    txt = open(answers).read().lower()
    got = {}
    for c in key:
        m = re.search(rf"{c['clip'][:-4]}\W+[^\n]*?\b(yes|no)\b", txt)
        got[c['clip']] = m.group(1) if m else None
    cat = [c for c in key if c['kind'] == 'catch']
    right = sum(1 for c in cat if got[c['clip']] == ('yes' if c['between'] else 'no'))
    out = [f"catch clips right: {right} of {len(cat)} (mark: 9 of 10) -> {'its answers on upload 1 COUNT' if right >= 9 else 'its answers on upload 1 are NOT evidence'}"]
    for c in key:
        out.append(f"{c['clip']}: {c['kind']}, {c['what']} | answer {got[c['clip']]}" + (f" | truth {'yes' if c['between'] else 'no'}" if c['kind'] == 'catch' else ''))
    print('\n'.join(out))
    return out


if __name__ == '__main__':
    if len(sys.argv) == 4 and sys.argv[1] == 'make':
        make(sys.argv[2], sys.argv[3])
    elif len(sys.argv) == 4 and sys.argv[1] == 'score':
        score(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
